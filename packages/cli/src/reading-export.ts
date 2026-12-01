// Local reading exports work directly from authored files without a scene or audio build.
import { randomUUID } from "node:crypto";
import { mkdir, realpath, rename, rm, writeFile } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import { strToU8, type Zippable } from "fflate";
import { loadReadingLesson, type ReadingLesson } from "./reading-lesson.js";
import { markdownBook, offlineHtml } from "./reading-render.js";
import { epub, uniqueFigures, zipFiles } from "./reading-epub.js";

const extensions = { epub: ".epub", mdx: ".mdx", wiki: ".md", html: ".html" };
export type ReadingFormat = keyof typeof extensions;

async function writeAtomic(path: string, contents: string | Uint8Array) {
  await mkdir(dirname(path), { recursive: true });
  const temp = join(dirname(path), "." + basename(path) + "." + randomUUID());
  try {
    await writeFile(temp, contents, { flag: "wx" });
    await rename(temp, path);
  } finally {
    await rm(temp, { force: true });
  }
}

export async function exportReading(lessonDir: string, requested?: string, out?: string) {
  if (!requested || !Object.hasOwn(extensions, requested)) throw new Error("lesson export requires --format epub, mdx, wiki or html");
  const format = requested as ReadingFormat;
  let inputs: string[] = [];
  const book = await loadReadingLesson(lessonDir, (paths) => { inputs = paths; });
  const safeName = book.id.replace(/[^\p{L}\p{N}._-]+/gu, "-").replace(/^\.+/, "") || "lesson";
  const file = resolve(out ?? join(lessonDir, "build", "reading", safeName + extensions[format]));
  // Compare the existing path as well as its spelling so a parent symlink cannot
  // redirect an explicit -o back into the narration or one of its source images.
  let existing = file;
  try { existing = await realpath(file); }
  catch (error) { if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error; }
  if (inputs.includes(file) || inputs.includes(existing)) throw new Error("Reading output would overwrite a lesson source file");
  const assets: string[] = [];
  if (format === "mdx" || format === "wiki") {
    for (const figure of uniqueFigures(book)) {
      const asset = join(dirname(file), figure.name);
      await writeAtomic(asset, figure.bytes);
      assets.push(asset);
    }
    await writeAtomic(file, markdownBook(book, format === "mdx"));
  } else {
    await writeAtomic(file, format === "epub" ? epub(book) : offlineHtml(book));
  }
  return { format, file, assets };
}

function markdownArchive(book: ReadingLesson, mdx: boolean) {
  const files: Zippable = { [mdx ? "lesson.mdx" : "lesson.md"]: strToU8(markdownBook(book, mdx)) };
  for (const figure of uniqueFigures(book)) files[figure.name] = figure.bytes;
  return zipFiles(files);
}

export async function bundleReadings(
  lessonDir: string,
  outputDir: string,
  options: { onInputs?: (paths: string[]) => void; interactiveHref?: string } = {},
): Promise<Record<ReadingFormat, string>> {
  const book = await loadReadingLesson(lessonDir, options.onInputs);
  const names = { epub: "lesson.epub", mdx: "lesson-mdx.zip", wiki: "lesson-wiki.zip", html: "lesson.html" };
  await writeAtomic(join(outputDir, names.epub), epub(book));
  await writeAtomic(join(outputDir, names.mdx), markdownArchive(book, true));
  await writeAtomic(join(outputDir, names.wiki), markdownArchive(book, false));
  await writeAtomic(join(outputDir, names.html), offlineHtml(book, options.interactiveHref));
  return names;
}
