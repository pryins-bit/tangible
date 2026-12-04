import type { LessonTracks } from "@tangible/core";
import { formatTime } from "./chrome.js";
import type { AudioClock } from "./clock.js";
import { studyButton, studyElement } from "./study-layouts-dom.js";

interface Note { time: number; text: string }

function isNote(value: unknown): value is Note {
  return typeof value === "object" && value !== null && "time" in value && typeof value.time === "number"
    && Number.isFinite(value.time) && value.time >= 0 && "text" in value && typeof value.text === "string";
}

/** Notes stay in this browser and belong to the specific hosted lesson. */
export function createStudyNotes(clock: AudioClock, tracks: LessonTracks): { el: HTMLElement } {
  const key = "tangible:study-notes:" + JSON.stringify([location.pathname, tracks.lessonId]);
  const el = studyElement("section", "xv-study-panel");
  const list = studyElement("ol", "xv-study-note-list");
  const status = studyElement("p", "xv-study-status");
  status.setAttribute("role", "status");
  let notes: Note[] = [];
  let canSave = true;

  function readSaved(): Note[] {
    const data: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    if (!Array.isArray(data) || !data.every(isNote)) throw new Error("Unreadable saved notes");
    return data;
  }

  const storageMessage = "이 브라우저에 저장할 수 없어 이번 열람 중에만 노트가 유지됩니다.";
  try {
    notes = readSaved();
  } catch {
    canSave = false;
    status.textContent = storageMessage;
  }

  const form = studyElement("form", "xv-study-note-form");
  const label = studyElement("label", "xv-study-note-label");
  label.append(studyElement("span", "xv-study-heading", "이 장면에 메모"));
  const input = studyElement("textarea", "xv-study-note-input");
  input.rows = 2;
  input.maxLength = 2000;
  input.placeholder = "다시 볼 이유나 떠오른 질문";
  label.append(input);
  const save = studyElement("button", "xv-study-button", "노트 저장");
  save.type = "submit";
  save.disabled = true;
  let anchor: number | undefined;
  input.oninput = () => {
    const hasText = input.value.trim().length > 0;
    save.disabled = !hasText;
    anchor = hasText ? (anchor ?? clock.t) : undefined;
    save.textContent = anchor === undefined ? "노트 저장" : `${formatTime(anchor)} 노트 저장`;
  };

  form.onsubmit = (event) => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    const note = { time: anchor ?? clock.t, text };
    if (canSave) {
      try {
        // Merge with the latest value when another tab did work between visits.
        const latest = [...readSaved(), note];
        localStorage.setItem(key, JSON.stringify(latest));
        notes = latest;
      } catch {
        canSave = false;
      }
    }
    if (!canSave) notes.push(note);
    status.textContent = canSave ? "이 브라우저에 노트를 저장했습니다." : storageMessage;
    input.value = "";
    save.disabled = true;
    save.textContent = "노트 저장";
    anchor = undefined;
    render();
    input.focus();
  };

  function render(): void {
    list.replaceChildren();
    for (const note of [...notes].sort((a, b) => a.time - b.time)) {
      const item = studyElement("li", "xv-study-note");
      const jump = studyButton(formatTime(note.time), () => clock.seek(Math.min(note.time, tracks.duration)));
      jump.setAttribute("aria-label", `${formatTime(note.time)} 메모 위치로 이동`);
      item.append(jump, studyElement("span", "xv-study-note-text", note.text));
      list.append(item);
    }
  }

  form.append(label, save);
  el.append(form, status, list);
  render();
  return { el };
}
