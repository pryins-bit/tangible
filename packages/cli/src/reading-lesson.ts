import { createHash } from "node:crypto";
import { readFile, realpath, stat } from "node:fs/promises";
import { extname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { parseScript, type ParsedScript } from "@tangible/compiler";
import { SaxesParser } from "saxes";
import { loadManifest } from "./manifest.js";

export interface ReadingBlock { kind: "text" | "math" | "note" | "activity"; text: string }
export interface Figure { name: string; mediaType: string; bytes: Buffer; alt: string; caption?: string }
export interface ReadingChapter { title: string; blocks: ReadingBlock[]; figures: Figure[] }
export interface ReadingLesson {
  id: string; title: string; promise: string; language: string; modified: string; chapters: ReadingChapter[];
}

function chaptersFromScript(script: ParsedScript, introduction: string): ReadingChapter[] {
  const chapters: ReadingChapter[] = [];
  let current: ReadingChapter = { title: introduction, blocks: [], figures: [] };
  let cursor = 0;
  let hasChapter = false;
  function addText(text: string) {
    for (const paragraph of text.trim().split(/\n\s*\n/)) {
      if (paragraph) current.blocks.push({ kind: "text", text: paragraph });
    }
  }
  for (const d of script.directives) {
    if (d.kind !== "chapter" && d.kind !== "board" && d.kind !== "pause") continue;
    let text = script.narration.slice(cursor, d.anchorOffset).trimEnd();
    // A spoken checkpoint is already included in the compiler's narration.
    // Move that occurrence into its activity block, preserving its position.
    if (d.kind === "pause" && d.speak && d.prompt) {
      const prompt = d.prompt.replace(/\s+/g, " ").trim();
      if (text.endsWith(prompt)) text = text.slice(0, -prompt.length);
    }
    addText(text);
    cursor = d.anchorOffset;
    if (d.kind === "chapter") {
      if (hasChapter || current.blocks.length) chapters.push(current);
      hasChapter = true;
      current = { title: d.title, blocks: [], figures: [] };
    } else if (d.kind === "board") {
      current.blocks.push({ kind: d.itemKind === "katex" ? "math" : "note", text: d.source });
    } else if (d.prompt) current.blocks.push({ kind: "activity", text: d.prompt });
  }
  addText(script.narration.slice(cursor));
  chapters.push(current);
  return chapters;
}

const imageTypes: Record<string, string> = { ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg" };
const svgElements = new Set("svg desc title g path line rect circle ellipse polyline polygon text tspan textPath defs marker use symbol clipPath mask pattern linearGradient radialGradient stop".split(" "));

function validateFigure(bytes: Buffer, ext: string, source: string): void {
  if (ext === ".png" && bytes.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"))) return;
  if ((ext === ".jpg" || ext === ".jpeg") && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return;
  if (ext !== ".svg") throw new Error(`Invalid image data for ${source}`);
  const parser = new SaxesParser({ xmlns: true });
  let first = true;
  const fail = () => { throw new Error(`${source}: use a standalone static SVG with local shapes, labels and presentation attributes`); };
  parser.on("doctype", fail);
  parser.on("processinginstruction", fail);
  parser.on("opentag", (tag) => {
    if ((first && tag.local !== "svg") || tag.uri !== "http://www.w3.org/2000/svg" || !svgElements.has(tag.local)) fail();
    first = false;
    for (const attr of Object.values(tag.attributes)) {
      if (/^on/i.test(attr.local) || attr.local === "base" || attr.local === "style") fail();
      if (attr.local === "href" && !/^#[\w.:-]+$/.test(attr.value)) fail();
      if (attr.uri === "http://www.w3.org/2000/xmlns/") continue;
      // SVG presentation attributes may reference a local gradient or marker.
      if (/url\s*\(/i.test(attr.value) && !/^url\(#[\w.:-]+\)$/.test(attr.value)) fail();
      if (/[\\]/.test(attr.value) || attr.value.includes("/*")) fail();
    }
  });
  parser.write(bytes.toString("utf8")).close();
}

export async function loadReadingLesson(lessonDir: string, onInputs?: (paths: string[]) => void): Promise<ReadingLesson> {
  const root = await realpath(lessonDir);
  const scriptPath = join(root, "script.md");
  const supplement = join(root, "reading.json");
  const inputs = [scriptPath, join(root, "lesson.yaml")];
  onInputs?.([...inputs, supplement]);
  const manifest = await loadManifest(root);
  const parsed = parseScript(await readFile(scriptPath, "utf8"), "script.md");
  let sidecar: { language?: unknown; figures?: unknown } = {};
  let source: string | undefined;
  try { source = await readFile(supplement, "utf8"); }
  catch (error) { if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error; }
  if (source !== undefined) {
    sidecar = JSON.parse(source);
    if (!sidecar || typeof sidecar !== "object" || Array.isArray(sidecar)) throw new Error("reading.json must be an object");
    inputs.push(supplement);
  }
  const declared = sidecar.language ?? parsed.frontMatter.language ?? parsed.frontMatter.lang;
  if (declared !== undefined && typeof declared !== "string") throw new Error("Reading language must be a BCP 47 language tag");
  const language = declared === undefined ? (/[가-힣]/.test(manifest.title + parsed.narration) ? "ko" : "en") : Intl.getCanonicalLocales(declared)[0];
  if (!language) throw new Error("Reading language must be a BCP 47 language tag");
  const chapters = chaptersFromScript(parsed, language.startsWith("ko") ? "들어가며" : "Introduction");
  const figures = sidecar.figures ?? [];
  if (!Array.isArray(figures)) throw new Error("reading.json figures must be an array");
  for (const figure of figures) {
    if (!figure || typeof figure.chapter !== "string" || typeof figure.src !== "string" || !figure.src || typeof figure.alt !== "string" || !figure.alt.trim() ||
      (figure.caption !== undefined && typeof figure.caption !== "string")) throw new Error("Each reading figure needs chapter, src and alt strings, with an optional caption");
    const matched = chapters.filter((chapter) => chapter.title === figure.chapter);
    if (matched.length !== 1) throw new Error(`Reading figure chapter must match one title: "${figure.chapter}"`);
    const ext = extname(figure.src).toLowerCase();
    if (!Object.hasOwn(imageTypes, ext) || isAbsolute(figure.src)) throw new Error(`Use a lesson-relative SVG, PNG or JPEG file: ${figure.src}`);
    const candidate = resolve(root, figure.src);
    const inside = (file: string) => {
      const path = relative(root, file);
      return path !== ".." && !path.startsWith(".." + sep) && !isAbsolute(path);
    };
    if (!inside(candidate)) throw new Error("Reading figure is outside the lesson directory");
    inputs.push(candidate);
    onInputs?.([...new Set([...inputs, supplement])]);
    const actual = await realpath(candidate);
    if (!inside(actual)) throw new Error("Reading figure is outside the lesson directory");
    const bytes = await readFile(actual);
    validateFigure(bytes, ext, figure.src);
    const hash = createHash("sha256").update(bytes).digest("hex");
    matched[0]!.figures.push({ name: `reading-assets/${hash.slice(0, 24)}${ext}`, mediaType: imageTypes[ext]!, bytes, alt: figure.alt.trim(), caption: figure.caption });
  }
  const mtimes = await Promise.all(inputs.map(async (path) => (await stat(path)).mtimeMs));
  const modified = new Date(Math.max(...mtimes)).toISOString().replace(/\.\d{3}Z$/, "Z");
  return { id: manifest.id, title: manifest.title, promise: manifest.promise, language, modified, chapters };
}
