import katex from "katex";
import type { Figure, ReadingBlock, ReadingChapter, ReadingLesson } from "./reading-lesson.js";

export function xml(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&apos;");
}

function markdownText(value: string): string {
  // Treat authored prose as text even if it resembles JSX, Markdown links or ESM.
  const entity = (ch: string) => `&#${ch.codePointAt(0)};`;
  return value.replace(/[&<>{}\\`*_!\[\]|#~=]/g, entity)
    .replace(/^(\s*)(import\b|export\b|[+\-]|\d+[.)])/gm, (_, space: string, word: string) => space + entity(word[0]!) + word.slice(1));
}

export function terms(book: ReadingLesson) {
  return book.language.startsWith("ko") ? { contents: "목차", activity: "탐구", back: "수업 장면으로 돌아가기" } :
    { contents: "Contents", activity: "Activity", back: "Return to the interactive lesson" };
}

function math(source: string): string {
  const expression = source.replace(/\\htmlClass\s*\{[^{}]*\}/g, "");
  const result = katex.renderToString(expression, { output: "mathml", displayMode: true, trust: false, throwOnError: false, strict: false });
  const start = result.indexOf("<math ");
  return start < 0 ? `<code>${xml(source)}</code>` : result.slice(start, result.indexOf("</math>", start) + 7);
}

function blockHtml(block: ReadingBlock, activity: string): string {
  if (block.kind === "math") return `<div class="equation">${math(block.text)}</div>`;
  if (block.kind === "activity") return `<aside class="activity"><strong>${activity}</strong><p>${xml(block.text)}</p></aside>`;
  if (block.kind === "note") return `<blockquote><p>${xml(block.text)}</p></blockquote>`;
  return `<p>${xml(block.text)}</p>`;
}

export const readingCss = `
:root{color-scheme:light}body{max-width:44rem;margin:0 auto;padding:1.5rem;color:#242522;background:white;font:1.05rem/1.8 Georgia,serif;overflow-wrap:anywhere}
h1,h2,nav,strong{font-family:system-ui,sans-serif;line-height:1.35}h1{font-size:2rem}h2{margin:2.6rem 0 1rem;font-size:1.45rem}
nav,figure,.activity,blockquote{margin:1.5rem 0}a{color:inherit;text-decoration:underline;text-underline-offset:.2em}
.activity,blockquote{border-inline-start:3px solid;padding:.6rem 1rem}.activity p{margin:.4rem 0}
figure img{display:block;max-width:100%;height:auto;margin:auto}figcaption{margin:.6rem 0;font-size:.92em}
.equation{margin:1.25rem 0;overflow-x:auto}math{max-width:100%}section{scroll-margin-top:1rem}
@media print{nav,.back{display:none}section+section{break-before:page}figure,.activity{break-inside:avoid}}
`.trim();

export function chapterHtml(book: ReadingLesson, chapter: ReadingChapter, href: (figure: Figure) => string): string {
  const blocks = chapter.blocks.map((block) => blockHtml(block, terms(book).activity));
  for (const figure of chapter.figures) {
    const caption = figure.caption ? `<figcaption>${xml(figure.caption)}</figcaption>` : "";
    blocks.push(`<figure><img src="${xml(href(figure))}" alt="${xml(figure.alt)}" />${caption}</figure>`);
  }
  return blocks.join("\n");
}

export function offlineHtml(book: ReadingLesson, interactiveHref?: string): string {
  if (interactiveHref && (/^[a-z][a-z0-9+.-]*:|^[/\\]/i.test(interactiveHref) || interactiveHref !== interactiveHref.trim() || /[\r\n\t]/.test(interactiveHref))) {
    throw new Error("Reading edition link must be a relative path to the lesson");
  }
  const labels = terms(book);
  const contents = book.chapters.map((c, i) => `<li><a href="#chapter-${i + 1}">${xml(c.title)}</a></li>`).join("\n");
  const body = book.chapters.map((c, i) => `<section id="chapter-${i + 1}"><h2>${xml(c.title)}</h2>\n${chapterHtml(book, c, (f) => `data:${f.mediaType};base64,${f.bytes.toString("base64")}`)}\n</section>`).join("\n");
  const back = interactiveHref ? `<a class="back" href="${xml(interactiveHref)}">${labels.back}</a>` : "";
  return `<!doctype html>
<html lang="${xml(book.language)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${xml(book.title)}</title><style>${readingCss}</style></head>
<body>${back}<header><h1>${xml(book.title)}</h1><p>${xml(book.promise)}</p></header>
<nav aria-label="${labels.contents}"><h2>${labels.contents}</h2><ol>${contents}</ol></nav><main>${body}</main></body></html>\n`;
}

export function markdownBook(book: ReadingLesson, mdx: boolean): string {
  const labels = terms(book);
  const lines = [`# ${markdownText(book.title)}`, markdownText(book.promise), `## ${labels.contents}`,
    book.chapters.map((c, i) => `- [${markdownText(c.title)}](#chapter-${i + 1})`).join("\n")];
  book.chapters.forEach((chapter, i) => {
    lines.push(`<a id="chapter-${i + 1}"></a>`, `## ${markdownText(chapter.title)}`);
    for (const block of chapter.blocks) {
      if (block.kind === "math") {
        if (mdx) lines.push(math(block.text).replaceAll("{", "&#123;").replaceAll("}", "&#125;"));
        else {
          const runs = block.text.match(/`+/g) ?? [];
          const fence = "`".repeat(Math.max(3, ...runs.map((r) => r.length + 1)));
          lines.push(`${fence}math\n${block.text}\n${fence}`);
        }
      } else {
        const text = markdownText(block.text);
        if (block.kind === "activity") lines.push(`> **${labels.activity}**\n>\n> ${text.replaceAll("\n", "\n> ")}`);
        else if (block.kind === "note") lines.push("> " + text.replaceAll("\n", "\n> "));
        else lines.push(text);
      }
    }
    for (const f of chapter.figures) {
      lines.push(`![${markdownText(f.alt.replace(/\s+/g, " "))}](./${f.name})`);
      if (f.caption) lines.push(markdownText(f.caption));
    }
  });
  return lines.join("\n\n") + "\n";
}
