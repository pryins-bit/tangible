// A separate reading surface keeps scene coordinates and the audio transport stable.
export const STUDY_LAYOUT_CSS = `
.xv-start-read { display: inline-flex; align-items: center; min-height: 44px; padding-inline: 5px; color: #d4ebff; text-underline-offset: .16em; font: 650 15px/1.5 system-ui, sans-serif; }
.xv-start-read:focus-visible { outline: 3px solid #91caff; outline-offset: -2px; }
.xv-study {
  --study-ink: #1d2936;
  --study-muted: #526474;
  --study-paper: #fff;
  --study-line: #cfdae1;
  --study-accent: #125565;
  max-width: 100%; color: var(--study-ink); background: var(--study-paper);
  border: 1px solid var(--study-line); text-align: start; overflow-wrap: anywhere;
  font: 15px/1.55 system-ui, sans-serif; color-scheme: light;
}
.xv-study, .xv-study * { box-sizing: border-box; }
.xv-study[hidden], .xv-study [hidden] { display: none !important; }
.xv-study-bar, .xv-study-label, .xv-study-card-head, .xv-study-card-actions { display: flex; align-items: center; }
.xv-study-bar { padding: 3px clamp(8px, 2vw, 20px); gap: 12px; justify-content: space-between; }
.xv-study-label { gap: 8px; flex: 0 0 auto; }
.xv-study-label-text { color: var(--study-muted); font-size: 12px; font-weight: 700; }
.xv-study-select {
  min-height: 44px; max-width: 100%; padding: 0 8px; border: 0; border-radius: 4px;
  background: var(--study-paper); color: var(--study-ink); font: 700 15px system-ui, sans-serif; cursor: pointer;
}
.xv-study-context { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--study-muted); font-size: 13px; }
.xv-study-panel { border-top: 1px solid var(--study-line); padding: 14px clamp(12px, 2vw, 24px) 18px; }
.xv-study-heading { display: block; margin: 0 0 10px; font: 700 17px/1.4 system-ui, sans-serif; letter-spacing: -.02em; }
.xv-study-button {
  border: 1px solid var(--study-line); border-radius: 6px; background: var(--study-paper); color: var(--study-ink);
  min-width: 44px; min-height: 44px; padding: 8px 12px; cursor: pointer; font: 650 15px/1.4 system-ui, sans-serif;
}
.xv-study-button:hover:not(:disabled) { border-color: var(--study-accent); }
.xv-study-button:disabled { opacity: .45; cursor: default; }
.xv-study :is(button, select, textarea):focus-visible { outline: 3px solid #1479a2; outline-offset: -3px; }
.xv-study-empty, .xv-study-status { margin: 8px 0 0; color: var(--study-muted); font-size: 14px; }
.xv-study-entries, .xv-study-note-list { padding: 0; margin: 0; list-style: none; }
.xv-study-entry, .xv-study-entry-text { min-width: 0; }
.xv-study-entry .xv-study-button { display: flex; width: 100%; align-items: baseline; gap: 12px; text-align: start; }
.xv-study-time, .xv-study-count { font: 650 13px/1.4 ui-monospace, monospace; font-variant-numeric: tabular-nums; }
.xv-study-time { flex: 0 0 auto; color: var(--study-accent); }
.xv-study[data-layout="chapters"] { --study-paper: #f3f9f8; --study-accent: #126458; --study-line: #b9d6cc; }
.xv-study[data-layout="chapters"] .xv-study-entries { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 205px), 1fr)); gap: 8px; }
.xv-study[data-layout="chapters"] .xv-study-entry .xv-study-button { min-height: 64px; height: 100%; padding: 12px; flex-direction: column; gap: 4px; background: #fff; }
.xv-study[data-layout="chapters"] .xv-study-entry [aria-current] { border-color: var(--study-accent); box-shadow: inset 3px 0 var(--study-accent); }
.xv-study[data-layout="transcript"] { --study-paper: #fffdf6; --study-ink: #332f27; --study-muted: #665f51; --study-line: #dfd7c4; --study-accent: #754e26; }
.xv-study[data-layout="transcript"] .xv-study-panel { max-width: 76ch; margin-inline: auto; }
.xv-study[data-layout="transcript"] .xv-study-entry + .xv-study-entry { border-top: 1px solid var(--study-line); }
.xv-study[data-layout="transcript"] .xv-study-entry .xv-study-button { border: 0; border-radius: 0; font: 17px/1.65 Georgia, "Noto Serif KR", serif; }
.xv-study[data-layout="transcript"] .xv-study-entry [aria-current] { background: #f5ebd5; box-shadow: inset 3px 0 var(--study-accent); }
.xv-study[data-layout="recall"] { --study-paper: #f5f5fd; --study-ink: #302b56; --study-muted: #5b5575; --study-line: #d5d0e7; --study-accent: #514285; }
.xv-study-card { margin-inline: auto; padding: clamp(14px, 3vw, 24px); max-width: 680px; border: 1px solid var(--study-line); border-radius: 12px; background: #fff; }
.xv-study-card-head { justify-content: space-between; }
.xv-study-count { color: var(--study-accent); }
.xv-study-card-time { font-size: 13px; background: transparent; }
.xv-study-phrase { margin: 15px 0; font: 650 clamp(18px, 3.2vw, 23px)/1.45 system-ui, sans-serif; }
.xv-study-response { margin: 10px 0; border-left: 3px solid var(--study-accent); padding-left: 10px; }
.xv-study-response:empty, .xv-study-status:empty { display: none; }
.xv-study-card-actions { flex-wrap: wrap; gap: 8px; }
.xv-study-card-actions button:nth-child(2), .xv-study-note-form > button { background: var(--study-accent); border-color: var(--study-accent); color: #fff; }
.xv-study[data-layout="notes"] { --study-paper: #f8f9fc; --study-ink: #27364a; --study-muted: #526278; --study-line: #cbd5e1; --study-accent: #38577b; }
.xv-study-note-form { display: flex; gap: 10px; align-items: end; }
.xv-study-note-label { display: block; flex: 1 1 auto; min-width: 0; }
.xv-study-note-input { display: block; width: 100%; min-height: 60px; resize: vertical; border: 1px solid var(--study-line); border-radius: 6px; padding: 9px; font: 16px/1.5 system-ui, sans-serif; color: var(--study-ink); background: #fff; }
.xv-study-note-list:not(:empty) { margin-top: 12px; }
.xv-study-note { display: flex; align-items: baseline; gap: 12px; border-top: 1px solid var(--study-line); padding-block: 5px; }
.xv-study-note .xv-study-button { color: var(--study-accent); font-variant-numeric: tabular-nums; }
.xv-study-note-text { min-width: 0; white-space: pre-wrap; }
@media (max-width: 520px) {
  .xv-study-note-form { align-items: stretch; flex-direction: column; }
  .xv-study-note-form > button { align-self: start; }
  .xv-study-bar { gap: 6px; }
}
`;
