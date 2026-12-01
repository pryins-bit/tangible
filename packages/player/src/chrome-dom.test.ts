// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import type { LessonTracks } from "@tangible/core";
import { AudioClock, type MediaClockSource } from "./clock.js";
import { Chrome } from "./chrome.js";

class FakeMedia implements MediaClockSource {
  currentTime = 0;
  paused = true;
  duration = 20;
  play() {
    this.paused = false;
  }
  pause() {
    this.paused = true;
  }
  addEventListener() {}
}

const tracks = { duration: 20, chapters: [], pauses: [] } as unknown as LessonTracks;

describe("Chrome scrubber", () => {
  it("does not fight the user's drag: value writes are suppressed while scrubbing", () => {
    const media = new FakeMedia();
    const clock = new AudioClock(media);
    const chrome = new Chrome(clock, tracks);
    const scrubber = chrome.el.querySelector(".xv-scrubber") as HTMLInputElement;

    chrome.update(5);
    expect(scrubber.value).toBe("250"); // 5/20 * 1000

    // Simulate a drag: the range fires `input` with the new value.
    scrubber.value = "600";
    scrubber.dispatchEvent(new Event("input"));
    expect(media.currentTime).toBe(12); // seeked to 0.6 * 20
    chrome.update(3); // frame loop tries to move it — should be ignored while scrubbing
    expect(scrubber.value).toBe("600");

    // Release: `change` clears scrubbing and the loop resumes.
    scrubber.dispatchEvent(new Event("change"));
    chrome.update(3);
    expect(scrubber.value).toBe("150");
  });

  it("drives the play/pause icon from the actual clock state each frame", () => {
    const media = new FakeMedia();
    const clock = new AudioClock(media);
    const chrome = new Chrome(clock, tracks);
    const playBtn = chrome.el.querySelector(".xv-play") as HTMLButtonElement;

    chrome.update(0);
    expect(playBtn.textContent).toBe("▶");
    expect(playBtn.getAttribute("aria-label")).toBe("재생");
    media.paused = false; // playing (as if any code/event changed it)
    chrome.update(0);
    expect(playBtn.textContent).toBe("⏸");
    expect(playBtn.getAttribute("aria-label")).toBe("일시정지");
  });

  it("labels playback controls and reports the captions state", () => {
    const chrome = new Chrome(new AudioClock(new FakeMedia()), tracks);
    const captions = chrome.el.querySelector(".xv-captions-toggle") as HTMLButtonElement;

    expect((chrome.el.querySelector(".xv-scrubber") as HTMLInputElement).ariaLabel).toBe("재생 위치");
    expect((chrome.el.querySelector(".xv-fullscreen") as HTMLButtonElement).ariaLabel).toBe("전체 화면 전환");
    expect(captions.getAttribute("aria-pressed")).toBe("false");
    captions.click();
    expect(captions.getAttribute("aria-pressed")).toBe("true");
    expect(captions.ariaLabel).toBe("자막 끄기");
  });

  it("steps by five seconds without passing either end or starting playback", () => {
    const media = new FakeMedia();
    const chrome = new Chrome(new AudioClock(media), tracks);
    const back = chrome.el.querySelector<HTMLButtonElement>(".xv-back")!;
    const forward = chrome.el.querySelector<HTMLButtonElement>(".xv-forward")!;
    media.currentTime = 3;
    back.click();
    expect(media.currentTime).toBe(0);
    forward.click();
    expect(media.currentTime).toBe(5);
    media.currentTime = 18;
    forward.click();
    expect(media.currentTime).toBe(20);
    expect(media.paused).toBe(true);
    expect(chrome.el.querySelector("a")).toBeNull();
  });

  it("pauses at actual cue starts by keyboard and touch, and restores five-second navigation", () => {
    const media = new FakeMedia();
    media.play();
    const chrome = new Chrome(new AudioClock(media), tracks, { cueStarts: [0, 2.345, 2.345, 7.2] });
    const unbind = chrome.bindKeys(chrome.el);
    const next = chrome.el.querySelector<HTMLButtonElement>(".xv-forward")!;
    const previous = chrome.el.querySelector<HTMLButtonElement>(".xv-back")!;
    const right = () => next.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    chrome.setStepNavigation(true);
    expect(media.paused).toBe(true);
    expect(next.ariaLabel).toBe("다음 설명");
    expect(chrome.el.querySelector(".xv-captions-toggle")?.getAttribute("aria-pressed")).toBe("true");
    right();
    expect(media.currentTime).toBe(2.35);
    media.play();
    next.click();
    expect(media.currentTime).toBe(7.2);
    expect(media.paused).toBe(true);
    right();
    expect(media.currentTime).toBe(7.2);
    previous.click();
    expect(media.currentTime).toBe(2.35);
    chrome.setStepNavigation(false);
    next.click();
    expect(media.currentTime).toBe(7.35);
    unbind();
  });

  it("uses chapters or checkpoints when a lesson has no narration cues", () => {
    const media = new FakeMedia();
    for (const fallback of [{ chapters: [{ t: 3, title: "A" }], pauses: [] }, { chapters: [], pauses: [{ t: 3, id: "a", prompt: "" }] }]) {
      media.currentTime = 0;
      const chrome = new Chrome(new AudioClock(media), { ...tracks, ...fallback });
      chrome.setStepNavigation(true);
      chrome.el.querySelector<HTMLButtonElement>(".xv-forward")!.click();
      expect(media.currentTime).toBe(3);
    }
    const empty = new Chrome(new AudioClock(media), tracks);
    empty.setStepNavigation(true);
    expect(empty.hasSteps).toBe(false);
    expect(empty.usesStepNavigation).toBe(false);
  });

  it("does not trigger playback shortcuts while the learner types a question", () => {
    const media = new FakeMedia();
    const chrome = new Chrome(new AudioClock(media), tracks);
    const target = document.createElement("div");
    const input = document.createElement("input");
    target.append(input);
    chrome.bindKeys(target);

    input.dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true }));
    expect(media.paused).toBe(true);
    target.dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true }));
    expect(media.paused).toBe(false);
  });
});
