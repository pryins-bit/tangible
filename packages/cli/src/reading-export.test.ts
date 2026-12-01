import { mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { strFromU8, unzipSync } from "fflate";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { scaffold } from "./scaffold.js";
import { loadReadingLesson } from "./reading-lesson.js";
import { bundleReadings, exportReading } from "./reading-export.js";

describe("lesson reading exports", () => {
  let root: string;
  let dir: string;
  const script = `도입 문장입니다.

@chapter(첫 장)
import hello from "world". {answer} <Widget /> & 실제 본문입니다.
[[이 글은 제작 메모입니다.]]
@board(equation: $x=\\frac12$)
@pause(prompt: "관찰해 보세요.")
아래의 문장을 읽으세요.
@chapter(두 번째 장)
@pause(prompt: "예측해 보세요.", speak: false)
마지막 문장입니다.`;
  const sidecar = { figures: [{ chapter: "첫 장", src: "assets/그림.svg", alt: "두 점 [비교] <안내>", caption: "좌표의 높이" }] };
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><circle cx="10" cy="10" r="5"/></svg>';

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), "tangible-reading-"));
    dir = join(root, "lesson");
    await scaffold("sample", { dir, quiet: true });
    await writeFile(join(dir, "script.md"), script);
    await writeFile(join(dir, "assets/그림.svg"), svg);
    await writeFile(join(dir, "reading.json"), JSON.stringify(sidecar));
  });
  afterEach(async () => { await rm(root, { recursive: true, force: true }); });

  it("preserves chapter order, prose, board math and spoken or silent prompts without duplication", async () => {
    const book = await loadReadingLesson(dir);
    expect(book.chapters.map((c) => c.title)).toEqual(["들어가며", "첫 장", "두 번째 장"]);
    expect(book.language).toBe("ko");
    const blocks = book.chapters.flatMap((c) => c.blocks);
    expect(blocks.filter((b) => b.kind === "activity").map((b) => b.text)).toEqual(["관찰해 보세요.", "예측해 보세요."]);
    expect(blocks.filter((b) => b.kind === "text").map((b) => b.text).join(" ")).not.toMatch(/관찰해 보세요|예측해 보세요|제작 메모|@board/);
    expect(blocks.find((b) => b.kind === "math")?.text).toBe("x=\\frac12");
    await writeFile(join(dir, "script.md"), "@chapter(빈 장)\n@chapter(다음 장)\n본문.");
    await rm(join(dir, "reading.json"));
    expect((await loadReadingLesson(dir)).chapters.map((c) => c.title)).toEqual(["빈 장", "다음 장"]);
  });

  it("writes an EPUB with first stored mimetype, navigation, ordered spine and packaged local images", async () => {
    const { file } = await exportReading(dir, "epub");
    const bytes = await readFile(file);
    expect(bytes.readUInt16LE(8)).toBe(0);
    expect(bytes.readUInt16LE(28)).toBe(0);
    const zip = unzipSync(bytes);
    expect(Object.keys(zip)[0]).toBe("mimetype");
    expect(strFromU8(zip.mimetype!)).toBe("application/epub+zip");
    expect(strFromU8(zip["META-INF/container.xml"]!)).toContain('full-path="EPUB/package.opf"');
    const opf = strFromU8(zip["EPUB/package.opf"]!);
    expect(opf).toContain('<dc:language>ko</dc:language>');
    expect(opf).toMatch(/<spine>.*chapter-1.*chapter-2.*chapter-3/);
    expect(strFromU8(zip["EPUB/nav.xhtml"]!)).toContain('href="chapter-2.xhtml">첫 장</a>');
    const chapter = strFromU8(zip["EPUB/chapter-2.xhtml"]!);
    expect(chapter).toContain("&lt;Widget /&gt;");
    expect(chapter).toContain("<math ");
    const image = /<img src="([^"]+)"/.exec(chapter)![1]!;
    expect(strFromU8(zip["EPUB/" + image]!)).toBe(svg);
  });

  it("produces offline HTML, editable source plus assets, and portable source ZIP downloads", async () => {
    const outputDir = join(root, "download");
    const watched: string[] = [];
    const names = await bundleReadings(dir, outputDir, { onInputs: (paths) => watched.push(...paths), interactiveHref: "../index.html" });
    expect(watched).toContain(join(dir, "assets/그림.svg"));
    const html = await readFile(join(outputDir, names.html), "utf8");
    expect(html).toContain('href="../index.html"');
    expect(html).toContain('src="data:image/svg+xml;base64,');
    for (const format of ["mdx", "wiki"] as const) {
      const { file, assets } = await exportReading(dir, format);
      const source = await readFile(file, "utf8");
      expect(source).toContain("[첫 장](#chapter-2)");
      expect(source).not.toMatch(/^import |<Widget|\{answer\}/m);
      expect(source).toContain(format === "mdx" ? "<math " : "```math");
      expect(assets).toHaveLength(1);
      expect(await readFile(assets[0]!, "utf8")).toBe(svg);
      const zip = unzipSync(await readFile(join(outputDir, names[format])));
      expect(strFromU8(zip[format === "mdx" ? "lesson.mdx" : "lesson.md"]!)).toBe(source);
      expect(Object.keys(zip).filter((name) => name.startsWith("reading-assets/"))).toHaveLength(1);
    }
  });

  it("rejects invalid or external figures and can export a lesson with no supplement or audio", async () => {
    const meta = join(dir, "reading.json");
    await writeFile(meta, JSON.stringify({ figures: [{ ...sidecar.figures[0], chapter: "missing" }] }));
    await expect(exportReading(dir, "html")).rejects.toThrow("must match one title");
    await writeFile(meta, JSON.stringify(sidecar));
    await writeFile(join(dir, "assets/그림.svg"), '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
    await expect(exportReading(dir, "html")).rejects.toThrow("standalone static SVG");
    await rm(join(dir, "assets/그림.svg"));
    await writeFile(join(root, "outside.svg"), svg);
    await symlink(join(root, "outside.svg"), join(dir, "assets/그림.svg"));
    await expect(exportReading(dir, "epub")).rejects.toThrow("outside the lesson");
    await rm(meta);
    await rm(join(dir, "scenes"), { recursive: true });
    expect((await exportReading(dir, "html")).assets).toEqual([]);
    await expect(exportReading(dir, "pdf")).rejects.toThrow("--format");
    await expect(exportReading(dir, "wiki", join(dir, "script.md"))).rejects.toThrow("overwrite a lesson source");
  });
});
