// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import type { LessonTracks } from "@tangible/core";
import { AudioClock } from "./clock.js";
import { StudyLayouts } from "./study-layouts.js";

const vtt = `WEBVTT

00:00:01.000 --> 00:00:02.900
단위원에서 반지름은 항상 하나입니다.

00:00:05.000 --> 00:00:06.000
두 번째 문장입니다.
`;

function open(id = "circles", captions = vtt) {
  const media = document.createElement("audio");
  const clock = new AudioClock(media);
  const tracks = { lessonId: id, duration: 10, chapters: [{ t: 2, title: "첫 장" }, { t: 6, title: "둘째 장" }] } as LessonTracks;
  const study = new StudyLayouts(clock, tracks, captions);
  document.body.append(study.el);
  const select = study.el.querySelector("select")!;
  function choose(value: string) {
    select.value = value;
    select.dispatchEvent(new Event("change"));
    return study.el.querySelector<HTMLElement>(".xv-study-panel:not([hidden])");
  }
  return { study, choose, clock };
}

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  document.body.replaceChildren();
});

describe("study layouts", () => {
  it("keeps existing media time across modes and seeks only when a timestamp is selected", () => {
    const { study, choose, clock } = open();
    clock.seek(4);
    const chapters = choose("chapters")!;
    expect(clock.t).toBe(4);
    expect(chapters.querySelector("[aria-current]")?.textContent).toContain("첫 장");
    chapters.querySelectorAll("button")[1]!.click();
    expect(clock.t).toBe(6);
    const script = choose("transcript")!;
    expect(script.querySelector("[aria-current]")?.textContent).toContain("두 번째 문장입니다.");
    script.querySelector("button")!.click();
    study.update(clock.t);
    expect(clock.t).toBe(1);
    expect(script.querySelector("[aria-current]")?.textContent).toContain("단위원에서");
    expect(choose("focus")).toBeNull();
    expect(clock.t).toBe(1);
  });

  it("reveals the author's complete original cue and hides the next answer on navigation", () => {
    const { choose } = open();
    const panel = choose("recall")!;
    expect(panel.textContent).not.toContain("항상 하나입니다.");
    const reveal = panel.querySelectorAll("button")[2]!;
    reveal.click();
    expect(panel.textContent).toContain("단위원에서 반지름은 항상 하나입니다.");
    panel.querySelectorAll("button")[3]!.click();
    expect(reveal.getAttribute("aria-expanded")).toBe("false");
    expect(panel.textContent).not.toContain("두 번째 문장입니다.");
    reveal.click();
    expect(panel.textContent).toContain("두 번째 문장입니다.");
  });

  it("handles lessons without narration cues", () => {
    const { choose } = open("empty", "WEBVTT");
    expect(choose("recall")?.textContent).toContain("대본이 없습니다");
    expect(choose("transcript")?.textContent).toContain("대본이 없습니다");
  });

  it("anchors a draft at first input, keeps it across layouts, and persists only within its lesson", () => {
    const { clock, choose } = open();
    clock.seek(3);
    let panel = choose("notes")!;
    const input = panel.querySelector("textarea")!;
    input.value = "왜 값이 변할까?";
    input.dispatchEvent(new Event("input"));
    clock.seek(7);
    choose("focus");
    panel = choose("notes")!;
    expect(panel.querySelector("textarea")!.value).toBe(input.value);
    panel.querySelector("form")!.requestSubmit();
    const reopened = open();
    const notes = reopened.choose("notes")!;
    expect(notes.textContent).toContain("왜 값이 변할까?");
    notes.querySelector<HTMLButtonElement>(".xv-study-note button")!.click();
    expect(reopened.clock.t).toBe(3);
    expect(open("other").choose("notes")!.textContent).not.toContain("왜 값이 변할까?");
  });

  it("retains a note in the session when browser storage cannot write", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("Quota exceeded"); });
    const panel = open().choose("notes")!;
    const input = panel.querySelector("textarea")!;
    input.value = "임시 메모";
    input.dispatchEvent(new Event("input"));
    panel.querySelector("form")!.requestSubmit();
    expect(panel.querySelector("[role=status]")?.textContent).toContain("이번 열람 중에만");
    expect(panel.querySelector("li")?.textContent).toContain("임시 메모");
  });
});
