// Static bundle (`lesson build --bundle`): build/site/ with a hashed-free player.js
// (esbuild IIFE), tracks/audio/captions, KaTeX CSS, and an index.html
// with a <noscript> fallback. No server-side anything.

import { build } from "esbuild";
import { createRequire } from "node:module";
import { mkdir, writeFile, copyFile, readFile, readdir, unlink, cp } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, resolve, relative, isAbsolute } from "node:path";
import { dirname } from "node:path";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { brotliCompress, constants as zlibConstants, gzip } from "node:zlib";
import type { Manifest } from "./manifest.js";
import { bundleReadings } from "./reading-export.js";
import type { AssistantLimits, LessonTracks } from "@tangible/core";

const require = createRequire(import.meta.url);
const brotliCompressAsync = promisify(brotliCompress);
const gzipAsync = promisify(gzip);
const COMPRESSIBLE_SITE_FILE = /\.(?:html|js|css|json|vtt)$/;
const MIN_COMPRESSIBLE_BYTES = 1024;

export async function bundleSite(lessonDir: string, manifest: Manifest, scenePath?: string, onInputs?: (paths: string[]) => void): Promise<string> {
  const outDir = join(lessonDir, "build", "site");
  await mkdir(outDir, { recursive: true });
  const playerPath = require.resolve("@tangible/player");
  const corePath = require.resolve("@tangible/core");
  const katexCss = createRequire(playerPath).resolve("katex/dist/katex.min.css");

  const sceneImports = manifest.scenes
    ? Object.entries(manifest.scenes).map(([, path], i) => `import { scene as scene${i} } from ${JSON.stringify(resolve(lessonDir, path))};`).join("\n")
    : `import { scene } from ${JSON.stringify(scenePath ?? resolve(lessonDir, manifest.scene))};`;
  const sceneOptions = manifest.scenes
    ? `scenes: { ${Object.keys(manifest.scenes).map((id, i) => `${JSON.stringify(id)}: scene${i}`).join(", ")} }, initialScene: ${JSON.stringify(manifest.initialScene)}`
    : "scene";
  const entry = `
import { Player, PLAYER_CSS, mimeForAudio, preferredAudioSource } from "@tangible/player";
${sceneImports}
const HAS_ASSISTANT = ${JSON.stringify(Boolean(manifest.assistant))};
const ASSISTANT_START_OPEN = ${JSON.stringify(manifest.assistant?.startOpen === true)};
const INTRODUCTION = ${JSON.stringify({ title: manifest.title })};
async function required(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(url + " returned " + response.status);
  return response;
}
async function main() {
  const [tracks, vtt, assistantContext] = await Promise.all([
    required("./tracks.json").then((response) => response.json()),
    required("./captions.vtt").then((response) => response.text()),
    HAS_ASSISTANT ? required("./assistant.json").then((response) => response.json()) : undefined,
  ]);
  const assistant = HAS_ASSISTANT ? { context: assistantContext, startOpen: ASSISTANT_START_OPEN } : undefined;
  const style = document.createElement("style"); style.textContent = PLAYER_CSS; document.head.append(style);
  const readingNav = document.querySelector(".xv-reading-links");
  const params = new URLSearchParams(location.search);
  if (params.has("export") || params.has("nochrome")) readingNav?.remove();
  const mount = document.getElementById("app");
  mount.replaceChildren();
  const player = new Player({
    mount,
    ${sceneOptions},
    tracks,
    captionsVtt: vtt,
    introduction: { ...INTRODUCTION, readUrl: document.querySelector(".xv-read-html")?.getAttribute("href") },
    audioLoader: async () => {
      const src = preferredAudioSource(tracks.audio.src);
      // Assistant-enabled releases use Tangible's own range-capable server, so
      // the media element can load the selected file directly.
      if (HAS_ASSISTANT) return [src];
      // Static Hugging Face Spaces may redirect large media through a signed CDN
      // URL that Safari cannot range-load. Fetch one supported encoding ourselves
      // and use a blob URL, which has no redirect or range negotiation.
      const buffer = await (await required("./" + src)).arrayBuffer();
      return [URL.createObjectURL(new Blob([buffer], { type: mimeForAudio(src) }))];
    },
    baseUrl: "",
    assistant,
  });
  window.__player = player;
  player.start();
}
main().catch((error) => {
  console.error("lesson loading failed:", error);
  const status = document.querySelector(".xv-bootstrap-status");
  if (status) status.textContent = "학습 자료를 불러올 수 없습니다. 연결을 확인한 뒤 새로고침하세요.";
});
`;

  const result = await build({
    stdin: { contents: entry, resolveDir: lessonDir, loader: "ts", sourcefile: "entry.ts" },
    outfile: join(outDir, "player.js"),
    bundle: true,
    format: "iife",
    platform: "browser",
    alias: { "@tangible/player": playerPath, "@tangible/core": corePath },
    logLevel: "silent",
    metafile: true,
  });
  const sceneInputs = Object.keys(result.metafile.inputs).map((path) => resolve(path)).filter((path) => {
    const local = relative(resolve(lessonDir), path);
    return local !== "" && !local.startsWith("..") && !isAbsolute(local) && existsSync(path);
  });
  const readings = await bundleReadings(lessonDir, join(outDir, "reading"), {
    interactiveHref: "../index.html",
    onInputs: (paths) => onInputs?.([...sceneInputs, ...paths]),
  });
  for (const name of await readdir(outDir)) {
    if (/^audio\.(wav|mp3|webm|m4a|ogg)$/.test(name) || /\.(?:br|gz)$/.test(name)) await unlink(join(outDir, name));
  }

  const src = join(lessonDir, "build", "lesson");
  const tracks = JSON.parse(await readFile(join(src, "tracks.json"), "utf8")) as LessonTracks;
  for (const f of ["tracks.json", "captions.vtt", ...tracks.audio.src]) await copyFile(join(src, f), join(outDir, f));
  if (existsSync(join(src, "assistant.json"))) await copyFile(join(src, "assistant.json"), join(outDir, "assistant.json"));
  await copyFile(katexCss, join(outDir, "katex.css"));
  await cp(join(dirname(katexCss), "fonts"), join(outDir, "fonts"), { recursive: true });
  await writeFile(join(outDir, "index.html"), indexHtml(manifest, readings));
  if (manifest.assistant) {
    await precompressSiteAssets(outDir);
    await bundleAssistantServer(outDir, manifest.assistant.limits);
  }
  return outDir;
}

/** Write smaller Brotli and gzip representations for browser text assets. */
export async function precompressSiteAssets(outDir: string): Promise<void> {
  for (const name of await readdir(outDir)) {
    if (/\.(?:br|gz)$/.test(name)) await unlink(join(outDir, name));
  }

  for (const name of await readdir(outDir)) {
    if (!COMPRESSIBLE_SITE_FILE.test(name)) continue;
    const source = await readFile(join(outDir, name));
    if (source.length < MIN_COMPRESSIBLE_BYTES) continue;
    const [brotli, gzipped] = await Promise.all([
      brotliCompressAsync(source, {
        params: { [zlibConstants.BROTLI_PARAM_QUALITY]: zlibConstants.BROTLI_MAX_QUALITY },
      }),
      gzipAsync(source, { level: zlibConstants.Z_BEST_COMPRESSION }),
    ]);
    if (brotli.length < source.length) await writeFile(join(outDir, `${name}.br`), brotli);
    if (gzipped.length < source.length) await writeFile(join(outDir, `${name}.gz`), gzipped);
  }
}

export async function bundleAssistantServer(outDir: string, limits: AssistantLimits): Promise<void> {
  const serverPath = join(dirname(fileURLToPath(import.meta.url)), "assistant-server.js");
  await build({
    stdin: {
      contents: `import { serveLesson } from ${JSON.stringify(serverPath)}; serveLesson({ siteDir: process.cwd(), port: Number(process.env.PORT ?? 7860), host: "0.0.0.0", limits: ${JSON.stringify(limits)} });`,
      resolveDir: outDir,
      sourcefile: "server-entry.mjs",
    },
    outfile: join(outDir, "server.mjs"),
    bundle: true,
    format: "esm",
    platform: "node",
    target: "node22",
    banner: {
      js: 'import { createRequire as __tangibleCreateRequire } from "node:module"; const require = __tangibleCreateRequire(import.meta.url);',
    },
    logLevel: "silent",
  });
  await writeFile(
    join(outDir, "Dockerfile"),
    "FROM node:22-slim\nWORKDIR /app\nCOPY . .\nENV PORT=7860\nEXPOSE 7860\nCMD [\"node\", \"server.mjs\"]\n",
  );
}

function indexHtml(manifest: Manifest, readings: Awaited<ReturnType<typeof bundleReadings>>): string {
  const title = escapeHtml(manifest.title);
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<link rel="stylesheet" href="katex.css">
<style>
body { margin: 0; font-family: system-ui, sans-serif; background: #0b111a; }
#app { width: 100%; }
.xv-reading-links { display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 2px 12px; padding: 6px 12px; background: #14212b; color: #fff; font: 14px/1.5 system-ui, sans-serif; }
.xv-reading-title { margin: 0; padding: 16px; color: #fff; text-align: center; font-size: 1.5rem; }
.xv-reading-links strong { margin-inline-end: 4px; }
.xv-reading-links a { display: inline-flex; align-items: center; min-height: 44px; padding: 0 4px; color: #d4ebff; text-underline-offset: .16em; }
.xv-reading-links a:focus-visible { outline: 2px solid currentColor; outline-offset: -2px; }
.xv-bootstrap { display: grid; place-items: center; width: min(100%, 177.7778dvh); aspect-ratio: 16 / 9; margin-inline: auto; padding: clamp(14px, 3vw, 28px); box-sizing: border-box; background: radial-gradient(circle at 50% 35%, #263b52 0%, #111a27 70%); color: #fff; }
.xv-bootstrap-content { width: min(560px, 100%); padding: clamp(22px, 3.5vw, 34px); border: 1px solid rgba(255, 255, 255, 0.18); border-radius: 20px; box-sizing: border-box; background: rgba(18, 27, 41, 0.84); box-shadow: 0 20px 60px rgba(0, 0, 0, 0.38); }
.xv-bootstrap h1 { margin: 0; font-size: clamp(26px, 4.2vw, 40px); line-height: 1.05; }
.xv-bootstrap-status { margin: 14px 0 0; color: #cbd8e4; font-size: 14px; }
@media (max-width: 520px) { .xv-bootstrap { align-items: start; padding: 12px; } .xv-bootstrap-content { padding: 20px; border-radius: 16px; } }
</style>
</head>
<body>
<div id="app"><div class="xv-bootstrap"><main class="xv-bootstrap-content"><h1>${title}</h1><p class="xv-bootstrap-status" role="status">학습 자료를 불러오는 중…</p></main></div></div>
<noscript><style>.xv-bootstrap { display: none; }</style><h1 class="xv-reading-title">${title}</h1></noscript>
<nav class="xv-reading-links" aria-label="읽기 자료">
<strong>읽기 자료</strong>
<a class="xv-read-html" href="./reading/${escapeHtml(readings.html)}">웹에서 읽기</a>
<a href="./reading/${escapeHtml(readings.epub)}" download>EPUB 받기</a>
<a href="./reading/${escapeHtml(readings.wiki)}" download>위키 원본 ZIP</a>
<a href="./reading/${escapeHtml(readings.mdx)}" download>MDX 원본 ZIP</a>
</nav>
<script src="player.js"></script>
</body>
</html>
`;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]!);
}
