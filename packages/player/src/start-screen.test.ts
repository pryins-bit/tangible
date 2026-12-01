// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { StartScreen } from "./start-screen.js";

describe("lesson start screen", () => {
  it("presents a concise lesson introduction", () => {
    const screen = new StartScreen({ title: "Title" }, { onStart: vi.fn(), onRetry: vi.fn() });

    expect(screen.el.querySelector("a")).toBeNull();
    expect(screen.el.querySelector(".xv-start-kind")).toBeNull();
    expect(screen.el.querySelector(".xv-start-promise")).toBeNull();
    expect(screen.el.querySelector(".xv-start-meta")).toBeNull();
    expect(screen.el.querySelector(".xv-start-interactive")?.textContent).toBe(
      "장면을 직접 조작해 보세요. 방금 본 설명은 5초씩 되짚을 수 있습니다.",
    );
  });

  it("offers the exported text before narration is ready and after an audio failure", () => {
    const screen = new StartScreen({ title: "읽기", readUrl: "./reading/lesson.html" }, { onStart: vi.fn(), onRetry: vi.fn() });
    const link = screen.el.querySelector("a")!;
    expect(link.textContent).toBe("글로 읽기");
    expect(link.getAttribute("href")).toBe("./reading/lesson.html");
    screen.setFailed("해설을 불러올 수 없습니다.");
    expect(screen.el.contains(link)).toBe(true);
  });

  it("switches its action from start to retry after a failure", () => {
    const onStart = vi.fn();
    const onRetry = vi.fn();
    const screen = new StartScreen({ title: "Title" }, { onStart, onRetry });
    screen.setReady();
    (screen.el.querySelector("button") as HTMLButtonElement).click();
    screen.setFailed("Could not load.");
    (screen.el.querySelector("button") as HTMLButtonElement).click();
    expect(onStart).toHaveBeenCalledOnce();
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("exposes the starting state", () => {
    const screen = new StartScreen({ title: "Title" }, { onStart: vi.fn(), onRetry: vi.fn() });
    screen.setReady();
    screen.setStarting();
    expect(screen.el.dataset.state).toBe("starting");
  });
});
