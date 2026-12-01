// Versioned JSON interface for a coding agent operating on local lesson files.
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { ParseError } from "@tangible/compiler";
import { checkLesson, lessonReference } from "./authoring.js";
import { exportReading } from "./reading-export.js";
import { scaffold } from "./scaffold.js";

const commands = {
  help: { usage: "help --json", description: "Discover the JSON authoring commands." },
  new: { usage: "new <id> [--lesson <dir>] --json", description: "Create a starter lesson and list its authored files." },
  ref: { usage: "ref [--lesson <dir>] [--scene <id>] --json", description: "Read the scene parameters and cue vocabulary." },
  export: { usage: "export --format epub|mdx|wiki|html [--lesson <dir>] [-o <file>] --json", description: "Write a reading edition and list its files." },
  check: { usage: "check [--lesson <dir>] --json", description: "Validate the lesson locally and return diagnostics." },
};

export async function runAuthoringJson(argv: string[]) {
  const command = argv[0] === "--help" || argv[0] === "-h" ? "help" : argv[0] ?? "";
  const header = { version: 1, command };
  try {
    if (!Object.hasOwn(commands, command)) throw new Error(`JSON output is available for: ${Object.keys(commands).join(", ")}`);
    const { values, positionals } = parseArgs({
      args: argv.slice(1),
      allowPositionals: true,
      options: {
        json: { type: "boolean" },
        lesson: { type: "string" },
        scene: { type: "string" },
        format: { type: "string" },
        out: { type: "string", short: "o" },
      },
    });
    if (values.scene !== undefined && (command !== "ref" || !values.scene.trim())) throw new Error("--scene requires ref and a scene id");
    if (values.lesson !== undefined && (command === "help" || !values.lesson.trim())) throw new Error("--lesson requires an authoring command and a directory");
    if ((values.format !== undefined || values.out !== undefined) && command !== "export") throw new Error("--format and --out require export");
    if (command === "new") {
      const [id] = positionals;
      if (positionals.length !== 1 || !id?.trim()) throw new Error(`Usage: lesson ${commands.new.usage}`);
      const result = await scaffold(id, { dir: resolve(values.lesson ?? id), quiet: true });
      return { ...header, ok: true, ...result };
    }
    if (positionals.length) throw new Error(`Unexpected argument "${positionals[0]}" for "${command}"`);
    if (command === "help") {
      return { ...header, ok: true, commands, exitCodes: { success: 0, error: 1 } };
    }

    const dir = resolve(values.lesson ?? ".");
    if (command === "export") return { ...header, ok: true, ...await exportReading(dir, values.format, values.out) };
    if (command === "ref") {
      const { lessonId, initialScene, scenes } = await lessonReference(dir, values.scene);
      const references = scenes.map(({ id, file, info }) => ({
        id,
        file,
        schema: info.schema,
        presets: info.presets ?? {},
        constants: info.constants ?? {},
        groups: info.groups ?? {},
        bakers: Object.fromEntries(Object.entries(info.bakers ?? {}).map(([name, { reads, writes }]) => [name, { reads, writes }])),
      }));
      return { ...header, ok: true, lessonId, initialScene, scenes: references };
    }
    const result = await checkLesson(dir);
    return { ...header, ok: !result.diagnostics.some((item) => item.severity === "error"), ...result };
  } catch (error) {
    const diagnostic = {
      severity: "error",
      message: error instanceof Error ? error.message : String(error),
      ...(error instanceof ParseError ? { loc: error.loc } : {}),
    };
    return { ...header, ok: false, diagnostics: [diagnostic] };
  }
}
