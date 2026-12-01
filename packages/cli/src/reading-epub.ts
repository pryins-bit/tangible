import { createHash } from "node:crypto";
import { strToU8, zipSync, type Zippable } from "fflate";
import type { Figure, ReadingLesson } from "./reading-lesson.js";
import { chapterHtml, readingCss, terms, xml } from "./reading-render.js";

export function uniqueFigures(book: ReadingLesson): Figure[] {
  return [...new Map(book.chapters.flatMap((c) => c.figures.map((f) => [f.name, f] as const))).values()];
}

export function zipFiles(files: Zippable): Uint8Array {
  return zipSync(files, { level: 6, mtime: new Date(1980, 0, 1) });
}

const declaration = '<?xml version="1.0" encoding="UTF-8"?>';

export function epub(book: ReadingLesson): Uint8Array {
  // EPUB's mimetype entry must be first, stored without compression or a newline.
  const files: Zippable = { mimetype: [strToU8("application/epub+zip"), { level: 0 }] };
  files["META-INF/container.xml"] = strToU8(`${declaration}<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="EPUB/package.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`);
  const language = xml(book.language);
  const page = (title: string, body: string) => strToU8(`${declaration}<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="${language}" lang="${language}"><head><title>${xml(title)}</title><link rel="stylesheet" href="reading.css" /></head><body>${body}</body></html>`);
  const manifest = ['<item id="contents" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>', '<item id="css" href="reading.css" media-type="text/css"/>'];
  const spine = ['<itemref idref="contents"/>'];
  const toc: string[] = [];
  for (const [i, chapter] of book.chapters.entries()) {
    const id = `chapter-${i + 1}`;
    const path = `${id}.xhtml`;
    const body = chapterHtml(book, chapter, (f) => f.name);
    const properties = body.includes("<math ") ? ' properties="mathml"' : "";
    manifest.push(`<item id="${id}" href="${path}" media-type="application/xhtml+xml"${properties}/>`);
    spine.push(`<itemref idref="${id}"/>`);
    toc.push(`<li><a href="${path}">${xml(chapter.title)}</a></li>`);
    files["EPUB/" + path] = page(chapter.title, `<section epub:type="chapter"><h1>${xml(chapter.title)}</h1>${body}</section>`);
  }
  for (const [i, figure] of uniqueFigures(book).entries()) {
    manifest.push(`<item id="figure-${i + 1}" href="${figure.name}" media-type="${figure.mediaType}"/>`);
    files["EPUB/" + figure.name] = figure.bytes;
  }
  const uid = "urn:sha256:" + createHash("sha256").update(JSON.stringify([book.id, book.title])).digest("hex");
  const title = xml(book.title);
  files["EPUB/package.opf"] = strToU8(`${declaration}<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="book-id" xml:lang="${language}"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="book-id">${uid}</dc:identifier><dc:title>${title}</dc:title><dc:language>${language}</dc:language><dc:description>${xml(book.promise)}</dc:description><meta property="dcterms:modified">${book.modified}</meta></metadata><manifest>${manifest.join("")}</manifest><spine>${spine.join("")}</spine></package>`);
  files["EPUB/nav.xhtml"] = page(book.title, `<h1>${title}</h1><p>${xml(book.promise)}</p><nav epub:type="toc" id="toc"><h2>${terms(book).contents}</h2><ol>${toc.join("")}</ol></nav>`);
  files["EPUB/reading.css"] = strToU8(readingCss);
  return zipFiles(files);
}
