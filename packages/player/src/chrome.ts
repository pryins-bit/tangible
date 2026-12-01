// Chrome — the controls bar: play/pause, elapsed/remaining, scrubber with chapter
// and pause-checkpoint ticks, captions toggle, fullscreen,
// and keyboard shortcuts.

import type { LessonTracks } from "@tangible/core";
import type { AudioClock } from "./clock.js";
import { pauseTime } from "./pause-gate.js";

/** m:ss (or h:mm:ss) for the readouts. */
export function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}

/** Marker positions (0..1) along the scrubber for chapters and pause checkpoints. */
export function tickFractions(tracks: LessonTracks): { chapters: number[]; pauses: number[] } {
  const d = tracks.duration || 1;
  return {
    chapters: tracks.chapters.map((c) => c.t / d),
    pauses: tracks.pauses.map((p) => pauseTime(p, d) / d),
  };
}

export interface ChromeOptions {
  onCaptionsToggle?: (on: boolean) => void;
  cueStarts?: number[];
}

export class Chrome {
  readonly el: HTMLElement;
  private playBtn: HTMLButtonElement;
  private scrubber: HTMLInputElement;
  private elapsed: HTMLElement;
  private captionsOn = false;
  private scrubbing = false;
  private scrubTimer?: ReturnType<typeof setTimeout>;
  private steps: number[];
  private stepNavigation = false;
  private back: HTMLButtonElement;
  private forward: HTMLButtonElement;
  private captionsButton: HTMLButtonElement;

  constructor(
    private clock: AudioClock,
    private tracks: LessonTracks,
    opts: ChromeOptions = {},
  ) {
    const doc = document;
    this.el = div("xv-chrome");
    const starts = opts.cueStarts?.length ? opts.cueStarts : tracks.chapters.map((entry) => entry.t);
    const positions = starts.length ? starts : tracks.pauses.map((pause) => pause.t);
    // AudioClock rounds to 10 ms. Seek inside the new cue when VTT uses finer timestamps.
    this.steps = [...new Set(positions.map((time) => Math.ceil(time * 100 - 1e-8) / 100))].sort((a, b) => a - b);

    this.playBtn = doc.createElement("button");
    this.playBtn.className = "xv-play";
    this.playBtn.type = "button";
    this.playBtn.textContent = "▶";
    this.playBtn.setAttribute("aria-label", "재생");
    this.playBtn.onclick = () => this.togglePlay();

    this.scrubber = doc.createElement("input");
    this.scrubber.type = "range";
    this.scrubber.min = "0";
    this.scrubber.max = "1000";
    this.scrubber.value = "0";
    this.scrubber.className = "xv-scrubber";
    this.scrubber.setAttribute("aria-label", "재생 위치");
    // Seek live while dragging; suppress the frame loop's value writes so the drag
    // isn't fought back to the playhead. Driven by `input` (fires on every value
    // change in all browsers) with a watchdog — robust to flaky pointer events on
    // range inputs. `change` (release) and the timeout clear it.
    const beginScrub = () => {
      this.scrubbing = true;
      clearTimeout(this.scrubTimer);
      this.scrubTimer = setTimeout(() => (this.scrubbing = false), 400);
    };
    this.scrubber.addEventListener("input", () => {
      this.clock.seek((Number(this.scrubber.value) / 1000) * this.duration());
      beginScrub();
    });
    this.scrubber.addEventListener("pointerdown", beginScrub);
    this.scrubber.addEventListener("change", () => {
      clearTimeout(this.scrubTimer);
      this.scrubbing = false;
    });

    this.elapsed = div("xv-elapsed");
    this.elapsed.textContent = "0:00 / 0:00";

    const captions = doc.createElement("button");
    this.captionsButton = captions;
    captions.className = "xv-captions-toggle";
    captions.type = "button";
    captions.textContent = "자막";
    captions.setAttribute("aria-label", "자막 켜기");
    captions.setAttribute("aria-pressed", "false");
    captions.onclick = () => {
      this.captionsOn = !this.captionsOn;
      captions.setAttribute("aria-pressed", String(this.captionsOn));
      captions.setAttribute("aria-label", this.captionsOn ? "자막 끄기" : "자막 켜기");
      opts.onCaptionsToggle?.(this.captionsOn);
    };

    const full = doc.createElement("button");
    full.className = "xv-fullscreen";
    full.type = "button";
    full.textContent = "⛶";
    full.setAttribute("aria-label", "전체 화면 전환");
    full.onclick = () => this.toggleFullscreen();

    const seekButton = (seconds: number, label: string) => {
      const button = doc.createElement("button");
      button.type = "button";
      button.className = seconds < 0 ? "xv-back" : "xv-forward";
      button.textContent = seconds < 0 ? "−5초" : "+5초";
      button.setAttribute("aria-label", label);
      button.onclick = () => this.navigate(seconds);
      return button;
    };

    this.back = seekButton(-5, "5초 뒤로");
    this.forward = seekButton(5, "5초 앞으로");
    this.el.append(this.playBtn, this.back, this.forward, this.scrubber, this.elapsed, captions, full);
  }

  get hasSteps(): boolean { return this.steps.length > 0; }
  get usesStepNavigation(): boolean { return this.stepNavigation; }

  setStepNavigation(requested: boolean): void {
    const enabled = requested && this.hasSteps;
    if (this.stepNavigation === enabled) return;
    this.stepNavigation = enabled;
    this.back.textContent = enabled ? "이전" : "−5초";
    this.forward.textContent = enabled ? "다음" : "+5초";
    this.back.setAttribute("aria-label", enabled ? "이전 설명" : "5초 뒤로");
    this.forward.setAttribute("aria-label", enabled ? "다음 설명" : "5초 앞으로");
    if (enabled) {
      if (this.clock.playing) this.clock.pause();
      if (!this.captionsOn) this.captionsButton.click();
    }
  }

  /** Global keyboard shortcuts; returns a disposer. */
  bindKeys(target: Window | HTMLElement = window): () => void {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const source = e.target instanceof Element ? e.target : null;
      // A slider has no use for the space bar, and a learner who has just moved one
      // during a checkpoint expects it to resume. Its arrow keys still move the slider.
      const slider = source?.matches('input[type="range"]') ?? false;
      const arrow = e.key === "ArrowRight" || e.key === "ArrowLeft";
      const transportArrow = arrow && this.stepNavigation && source?.matches(".xv-back, .xv-forward, .xv-play");
      if (!slider && !transportArrow && source?.closest("input, textarea, select, button, a, [contenteditable=true]")) return;
      if (e.key === " " || e.key === "k") {
        e.preventDefault();
        this.togglePlay();
      } else if (slider) return;
      else if (e.key === "f") this.toggleFullscreen();
      else if (arrow) {
        e.preventDefault();
        this.navigate(e.key === "ArrowRight" ? 5 : -5);
      }
    };
    (target as HTMLElement).addEventListener("keydown", onKey as EventListener);
    return () => (target as HTMLElement).removeEventListener("keydown", onKey as EventListener);
  }

  update(t: number): void {
    const d = this.duration();
    if (!this.scrubbing) this.scrubber.value = String(d > 0 ? Math.round((t / d) * 1000) : 0);
    this.elapsed.textContent = `${formatTime(t)} / ${formatTime(d)}`;
    // Drive the icon from the actual state (robust to browsers that fire media
    // play/pause events unreliably, e.g. Safari), but write it only when it
    // changes: this runs every frame, and WebKit drops a click whose button text
    // is replaced while the mouse is held down.
    const icon = this.clock.playing ? "⏸" : "▶";
    if (this.playBtn.textContent !== icon) {
      this.playBtn.textContent = icon;
      this.playBtn.setAttribute("aria-label", this.clock.playing ? "일시정지" : "재생");
    }
  }

  private navigate(seconds: number): void {
    if (!this.stepNavigation) {
      this.clock.seek(Math.min(this.duration(), this.clock.t + seconds));
      return;
    }
    if (this.clock.playing) this.clock.pause();
    const now = this.clock.t;
    if (seconds > 0) {
      const next = this.steps.find((time) => time > now);
      if (next !== undefined) this.clock.seek(next);
    } else {
      let previous = 0;
      for (const time of this.steps) {
        if (time >= now) break;
        previous = time;
      }
      this.clock.seek(previous);
    }
  }

  private togglePlay(): void {
    if (this.clock.playing) this.clock.pause();
    else void this.clock.play();
  }

  private toggleFullscreen(): void {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void (this.el.closest(".xv-shell") ?? this.el.closest(".xv-player"))?.requestFullscreen?.();
  }

  private duration(): number {
    return this.clock.duration || this.tracks.duration;
  }
}

function div(className: string): HTMLElement {
  const d = document.createElement("div");
  d.className = className;
  return d;
}
