// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { DisplaySettings } from "./display-settings.js";

function mount() {
  const shell = document.createElement("div");
  const scene = document.createElement("div");
  const study = document.createElement("section");
  shell.append(scene);
  document.body.append(shell);
  const settings = new DisplaySettings(shell);
  study.append(settings.toggle, settings.panel);
  settings.attachStudy(study);
  function change(label: string, value: string) {
    const field = Array.from(settings.panel.querySelectorAll("label")).find((item) => item.firstElementChild?.textContent === label)!;
    const control = field.querySelector("select, input") as HTMLSelectElement | HTMLInputElement;
    control.value = value;
    control.dispatchEvent(new Event(control.tagName === "INPUT" ? "input" : "change"));
  }
  return { shell, scene, study, settings, change };
}

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  document.body.replaceChildren();
});

describe("learner display settings", () => {
  it("connects a keyboard-accessible disclosure and keeps the chosen reading order in the DOM", () => {
    const { shell, scene, study, settings, change } = mount();
    expect(shell.firstElementChild).toBe(scene);
    expect(settings.toggle.getAttribute("aria-controls")).toBe(settings.panel.id);
    expect(settings.panel.hidden).toBe(true);
    expect(Array.from(settings.panel.querySelectorAll("select"), (item) => item.getAttribute("aria-label"))).toEqual(["글자 크기", "화면 색상", "읽기 순서", "이동 단위"]);
    settings.toggle.click();
    const field = settings.panel.querySelector("select")!;
    field.focus();
    change("읽기 순서", "reading");
    expect(shell.firstElementChild).toBe(study);
    expect(document.activeElement).toBe(field);
    field.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(settings.panel.hidden).toBe(true);
    expect(document.activeElement).toBe(settings.toggle);
    change("읽기 순서", "scene");
    expect(shell.lastElementChild).toBe(study);
  });

  it("restores preferences before scene creation and resets only these preferences", () => {
    const { shell, change } = mount();
    const changed = vi.fn();
    shell.addEventListener("xv:appearancechange", changed);
    localStorage.setItem("tangible.study.notes", "keep");
    change("글자 크기", "largest");
    change("화면 색상", "night");
    change("강조색", "#171717");
    change("이동 단위", "step");
    expect(changed).toHaveBeenCalledTimes(4);
    const restored = mount();
    expect(restored.shell.dataset).toMatchObject({ xvFont: "largest", xvPalette: "night", xvNavigation: "step" });
    expect(restored.shell.style.getPropertyValue("--xv-reading-scale")).toBe("1.5");
    expect(restored.settings.panel.querySelector("input")!.value).toBe("#171717");
    expect(restored.shell.style.getPropertyValue("--xv-accent")).not.toBe("#171717");
    expect(restored.shell.style.getPropertyValue("--xv-on-accent")).toBe("#000000");
    restored.settings.panel.querySelector("button")!.click();
    expect(mount().shell.dataset).toMatchObject({ xvFont: "standard", xvPalette: "original", xvOrder: "scene", xvNavigation: "time" });
    expect(localStorage.getItem("tangible.study.notes")).toBe("keep");
  });

  it("handles malformed saved values and applies settings when saving is blocked", () => {
    localStorage.setItem("tangible.display.v1", JSON.stringify({ font: "__proto__", palette: "night", accent: "red" }));
    const { shell, settings, change } = mount();
    expect(shell.dataset).toMatchObject({ xvFont: "standard", xvPalette: "night" });
    expect(shell.hasAttribute("data-xv-custom-accent")).toBe(false);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("blocked"); });
    change("글자 크기", "large");
    expect(shell.style.getPropertyValue("--xv-reading-scale")).toBe("1.25");
    expect(settings.panel.querySelector("[role=status]")!.textContent).toContain("이 탭");
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("blocked"); });
    expect(mount().shell.dataset.xvPalette).toBe("original");
  });

  it("notifies navigation only when its effective setting changes", () => {
    const { settings, change } = mount();
    const changed = vi.fn();
    settings.onNavigationChange = changed;
    change("이동 단위", "step");
    expect(changed).toHaveBeenCalledExactlyOnceWith(true);
    change("글자 크기", "large");
    expect(changed).toHaveBeenCalledTimes(1);
    settings.setStepNavigationAvailable(false);
    expect(settings.stepNavigation).toBe(false);
    settings.setStepNavigationAvailable(true);
    expect(settings.stepNavigation).toBe(true);
    settings.panel.querySelector("button")!.click();
    expect(changed).toHaveBeenLastCalledWith(false);
  });
});
