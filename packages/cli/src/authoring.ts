// Provider-free authoring operations, shared by human-readable and JSON commands.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { check, parseScript, type Diagnostic } from "@tangible/compiler";
import { buildAssistantContext } from "./assistant-context.js";
import { loadManifest, sceneFile } from "./manifest.js";
import { loadLessonScenes } from "./scene-loader.js";

type AuthoringDiagnostic = Omit<Diagnostic, "loc"> & { loc?: Diagnostic["loc"] };

export async function checkLesson(lessonDir: string) {
  const manifest = await loadManifest(lessonDir);
  const scene = await loadLessonScenes(lessonDir, manifest, { requireRuntime: true });
  const script = await readFile(join(lessonDir, "script.md"), "utf8");
  const diagnostics: AuthoringDiagnostic[] = check(parseScript(script, "script.md"), scene);
  try {
    await buildAssistantContext(lessonDir, manifest, scene, script);
  } catch (error) {
    diagnostics.push({ severity: "error", message: `assistant: ${error instanceof Error ? error.message : String(error)}` });
  }
  return { lessonId: manifest.id, diagnostics };
}

export async function lessonReference(lessonDir: string, selected?: string) {
  const manifest = await loadManifest(lessonDir);
  const scene = await loadLessonScenes(lessonDir, manifest);
  const ids = selected !== undefined ? [selected] : manifest.scenes ? Object.keys(manifest.scenes) : [null];
  const scenes = ids.map((id) => {
    const file = sceneFile(manifest, id ?? undefined);
    const info = id === null ? scene : scene.scenes![id]!;
    return { id, file, info };
  });
  return { lessonId: manifest.id, initialScene: manifest.initialScene ?? null, scenes };
}
