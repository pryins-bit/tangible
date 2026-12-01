// @vitest-environment jsdom
import { expect, it, vi } from "vitest";
import type { SceneContext } from "@tangible/player";
import { constants, scene } from "./scene.js";

it("preserves the reference height while the learner reflects or rotates the point", () => {
  const overlay = document.createElement("div");
  const canvas = document.createElement("canvas");
  const player = document.createElement("div");
  player.append(canvas, overlay);
  const write = vi.fn();
  const ctx: SceneContext = {
    canvas, overlay, write, reset: vi.fn(), pause: vi.fn(),
    viewport: () => ({ width: 390, height: 416 }),
    size: () => ({ width: 390, height: 416, scale: 1, canvasScale: 1 }),
  };
  const instance = scene.create(ctx);
  const defaults = Object.fromEntries(Object.entries(scene.schema).map(([key, spec]) => [key, spec.default]));
  const render = (theta: number) => instance.render({ ...defaults, theta, referenceAngle: constants.A60 }, { dt: 0, activity: {} });
  const slider = overlay.querySelector("input")!;
  const current = overlay.querySelector(".point")!;
  const reference = overlay.querySelector(".reference")!;
  render(constants.A120);
  expect(Number(current.getAttribute("cx"))).toBeCloseTo(-50);
  expect(Number(current.getAttribute("cy"))).toBeCloseTo(Number(reference.getAttribute("cy")));
  expect(overlay.querySelector("output")!.textContent).toContain("x = -0.50 · y = 0.87");
  render(constants.A240);
  expect(Number(current.getAttribute("cx"))).toBeCloseTo(-50);
  expect(Number(current.getAttribute("cy"))).toBeCloseTo(-Number(reference.getAttribute("cy")));
  expect(slider.getAttribute("aria-valuetext")).toBe("240° · x = -0.50 · y = -0.87");
  slider.value = "150";
  slider.dispatchEvent(new Event("input"));
  expect(write).toHaveBeenCalledWith("theta", constants.A150);
  instance.dispose();
  expect(overlay.children).toHaveLength(0);
  expect(player.classList.contains("ko-circle-player")).toBe(false);
});
