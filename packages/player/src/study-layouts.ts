// Supplement the live scene with the lesson's own chapters, narration, and review tools.
import type { LessonTracks } from "@tangible/core";
import { parseVtt } from "./captions.js";
import { formatTime } from "./chrome.js";
import type { AudioClock } from "./clock.js";
import { studyButton, studyElement } from "./study-layouts-dom.js";
import { createStudyNotes } from "./study-layouts-notes.js";

const layouts = {
  focus: "장면 집중",
  chapters: "챕터 지도",
  transcript: "대본 읽기",
  recall: "회상 카드",
  notes: "복습 노트",
} as const;

type Layout = keyof typeof layouts;
interface StudyEntry { time: number; text: string }
interface Panel { el: HTMLElement; update?: (time: number) => void }

// The compiler supplies ascending timestamps. A seek can jump either way.
function positionAt(entries: StudyEntry[], time: number): number {
  let low = 0;
  let high = entries.length;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (entries[mid]!.time <= time) low = mid + 1;
    else high = mid;
  }
  return low - 1;
}

function seekList(entries: StudyEntry[], clock: AudioClock, title: string, empty: string): Panel {
  const el = studyElement("section", "xv-study-panel");
  el.append(studyElement("h2", "xv-study-heading", title));
  if (!entries.length) {
    el.append(studyElement("p", "xv-study-empty", empty));
    return { el };
  }

  const list = studyElement("ol", "xv-study-entries");
  const buttons = entries.map(({ time, text }) => {
    const li = studyElement("li", "xv-study-entry");
    const button = studyButton("", () => clock.seek(time));
    button.append(studyElement("span", "xv-study-time", formatTime(time)), studyElement("span", "xv-study-entry-text", text));
    li.append(button);
    list.append(li);
    return button;
  });
  el.append(list);
  let active = -1;
  return {
    el,
    update(time) {
      const next = positionAt(entries, time);
      if (next === active) return;
      buttons[active]?.removeAttribute("aria-current");
      buttons[next]?.setAttribute("aria-current", "true");
      active = next;
    },
  };
}

function recallCards(entries: StudyEntry[], clock: AudioClock): Panel {
  const el = studyElement("section", "xv-study-panel");
  el.append(studyElement("h2", "xv-study-heading", "가려진 설명 떠올리기"));
  if (!entries.length) {
    el.append(studyElement("p", "xv-study-empty", "이 수업에는 회상 카드에 사용할 대본이 없습니다."));
    return { el };
  }

  let index = Math.max(0, positionAt(entries, clock.t));
  let revealed = false;
  const card = studyElement("div", "xv-study-card");
  const count = studyElement("span", "xv-study-count");
  const phrase = studyElement("p", "xv-study-phrase");
  const response = studyElement("p", "xv-study-response");
  response.setAttribute("aria-live", "polite");
  const timeline = studyButton("", () => clock.seek(entries[index]!.time));
  timeline.classList.add("xv-study-card-time");
  const head = studyElement("div", "xv-study-card-head");
  head.append(count, timeline);
  const reveal = studyButton("정답 확인", () => {
    revealed = !revealed;
    draw();
  });
  const previous = studyButton("이전", () => move(-1));
  const next = studyButton("다음", () => move(1));
  const actions = studyElement("div", "xv-study-card-actions");
  actions.append(previous, reveal, next);
  card.append(head, phrase, response, actions);
  el.append(card);

  function move(direction: number): void {
    index += direction;
    revealed = false;
    draw();
  }

  function draw(): void {
    const { text, time } = entries[index]!;
    const words = text.split(/\s+/u);
    const split = Math.ceil(words.length / 2);
    // Complete the author's sentence. Short cues without word breaks remain one recall unit.
    const prefix = words.length >= 3 ? words.slice(0, split).join(" ") + " " : "";
    phrase.textContent = prefix ? prefix + "〔 … 〕" : "이 시점의 설명을 떠올려 보세요.";
    response.textContent = revealed ? text : "";
    count.textContent = `${index + 1} / ${entries.length}`;
    timeline.textContent = `${formatTime(time)}로 이동`;
    reveal.textContent = revealed ? "정답 가리기" : "정답 확인";
    reveal.setAttribute("aria-expanded", String(revealed));
    previous.disabled = index === 0;
    next.disabled = index === entries.length - 1;
  }
  draw();
  return { el };
}

export class StudyLayouts {
  readonly el = studyElement("section", "xv-study");
  private select = studyElement("select", "xv-study-select");
  private panels = new Map<Layout, Panel>();
  private entries: StudyEntry[];
  private chapters: StudyEntry[];
  private context = studyElement("span", "xv-study-context");
  private active: Layout = "focus";
  private chapter = -2;

  constructor(private clock: AudioClock, private tracks: LessonTracks, vtt: string) {
    this.entries = parseVtt(vtt).map((cue) => ({ time: cue.start, text: cue.text }));
    this.chapters = tracks.chapters.map((entry) => ({ time: entry.t, text: entry.title }));

    this.el.setAttribute("aria-label", "학습 화면");
    this.el.dataset.layout = this.active;
    const bar = studyElement("div", "xv-study-bar");
    const label = studyElement("label", "xv-study-label");
    label.append(studyElement("span", "xv-study-label-text", "학습 화면"));
    for (const [value, name] of Object.entries(layouts)) this.select.add(new Option(name, value));
    this.select.setAttribute("aria-label", "학습 화면 선택");
    this.select.onchange = () => this.show(this.select.value as Layout);
    label.append(this.select);
    bar.append(label, this.context);
    this.el.append(bar);
    this.update(clock.t);
  }

  mountSettings(toggle: HTMLButtonElement, panel: HTMLElement): void {
    const bar = this.el.querySelector(".xv-study-bar")!;
    bar.append(toggle);
    bar.after(panel);
  }

  update(time: number): void {
    if (this.el.hidden) return;
    const chapter = positionAt(this.chapters, time);
    if (this.chapter !== chapter) {
      this.chapter = chapter;
      this.context.textContent = this.chapters[chapter]?.text ?? "";
    }
    this.panels.get(this.active)?.update?.(time);
  }

  private show(layout: Layout): void {
    const previous = this.panels.get(this.active);
    if (previous) previous.el.hidden = true;
    this.active = layout;
    this.el.dataset.layout = layout;
    if (layout === "focus") return;
    let panel = this.panels.get(layout);
    if (!panel) {
      switch (layout) {
        case "chapters":
          panel = seekList(this.chapters, this.clock, "챕터별로 이동", "이 수업에는 등록된 챕터가 없습니다.");
          break;
        case "transcript":
          panel = seekList(this.entries, this.clock, "문장별 대본", "이 수업에는 대본이 없습니다.");
          break;
        case "recall":
          panel = recallCards(this.entries, this.clock);
          break;
        case "notes":
          panel = createStudyNotes(this.clock, this.tracks);
          break;
      }
      this.panels.set(layout, panel);
      this.el.append(panel.el);
    }
    panel.el.hidden = false;
    this.update(this.clock.t);
  }
}
