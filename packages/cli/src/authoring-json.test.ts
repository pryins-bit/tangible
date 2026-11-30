import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { runAuthoringJson } from "./authoring-json.js";

describe("machine-readable authoring", () => {
  it("discovers the supported commands and rejects a command or option outside the protocol", async () => {
    expect(await runAuthoringJson(["help", "--json"])).toMatchObject({
      version: 1, command: "help", ok: true,
      commands: { new: { usage: expect.any(String) }, ref: { usage: expect.any(String) }, check: { usage: expect.any(String) } },
      exitCodes: { success: 0, error: 1 },
    });
    for (const args of [["deploy", "--json"], ["check", "--unknown", "--json"], ["new", "--json"], ["ref", "--lesson", "--json"]]) {
      expect(await runAuthoringJson(args)).toMatchObject({ ok: false, diagnostics: [{ severity: "error" }] });
    }
  });

  it("creates, inspects, diagnoses and repairs a generated lesson without credentials", async () => {
    const root = await mkdtemp(join(tmpdir(), "tangible-json-"));
    const directory = join(root, "my lesson");
    const flags = ["--lesson", directory, "--json"];
    try {
      const create = () => runAuthoringJson(["new", "demo", ...flags]);
      const attempts = await Promise.all([create(), create()]);
      expect(attempts.map((attempt) => attempt.ok).sort()).toEqual([false, true]);
      expect(attempts.find((r) => r.ok)).toMatchObject({
        command: "new", lessonId: "demo", directory,
        files: expect.arrayContaining(["lesson.yaml", "script.md", "scenes/scene.ts"]),
      });
      expect(attempts.find((r) => !r.ok)).toMatchObject({ diagnostics: [{ message: expect.stringContaining("refuses to overwrite") }] });
      expect(await runAuthoringJson(["ref", ...flags])).toMatchObject({
        ok: true, initialScene: null, scenes: [{ id: null, file: "./scenes/scene.ts", schema: {
          amount: { type: { kind: "scalar", range: [0, 100] }, default: 30, ownership: "script" },
        } }],
      });
      const scriptPath = join(directory, "script.md");
      const original = await readFile(scriptPath, "utf8");
      await writeFile(scriptPath, "Narration.\n@cue(amont -> 60)\n");
      expect(await runAuthoringJson(["check", ...flags])).toMatchObject({
        ok: false, lessonId: "demo", diagnostics: [{ severity: "error", message: expect.stringContaining('did you mean "amount"'), loc: { file: "script.md", line: 2, col: 1 } }],
      });
      await writeFile(scriptPath, "Narration.\n@pause(prompt: \"Think\", speak: never)\n");
      expect(await runAuthoringJson(["check", ...flags])).toMatchObject({
        ok: false, diagnostics: [{ severity: "error", loc: { file: "script.md", line: 2, col: 1 } }],
      });
      await writeFile(scriptPath, original);
      expect(await runAuthoringJson(["check", ...flags])).toEqual({ version: 1, ok: true, command: "check", lessonId: "demo", diagnostics: [] });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("preserves local parameter names and selects the requested registered scene", async () => {
    const flags = ["--lesson", "lessons/unit-circle", "--json"];
    expect(await runAuthoringJson(["ref", "--scene", "cosine", ...flags])).toMatchObject({
      ok: true, initialScene: "circle", scenes: [{ id: "cosine", schema: { theta: { type: { kind: "scalar" } } } }],
    });
    expect(await runAuthoringJson(["ref", "--scene", "missing", ...flags])).toMatchObject({
      ok: false, diagnostics: [{ message: expect.stringContaining('unknown scene "missing"') }],
    });
  });
});
