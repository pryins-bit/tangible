// Type scales apply to reading surfaces. Authored canvases can opt into the shell variables.
export const DISPLAY_SETTINGS_CSS = `
.xv-study-bar { flex-wrap: wrap; }
.xv-study-context { flex: 1 1 0; }
.xv-display-toggle, .xv-display-reset {
  min-height: 44px; padding: 6px 12px; border: 1px solid var(--study-line); border-radius: 6px;
  background: var(--study-paper); color: var(--study-ink); font: 600 14px/1.4 system-ui, sans-serif; cursor: pointer;
}
.xv-display-toggle[aria-expanded="true"] { border-color: var(--study-accent); }
.xv-display-panel { border-top: 1px solid var(--study-line); padding: 12px clamp(12px, 2vw, 24px); }
.xv-display-fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 132px), 1fr)); gap: 10px 14px; }
.xv-display-field { display: grid; gap: 3px; color: var(--study-muted); font-weight: 600; }
.xv-display-field :is(select, input) {
  min-width: 0; width: 100%; min-height: 44px; border: 1px solid var(--study-line); border-radius: 5px;
  padding: 4px 8px; color: var(--study-ink); background: var(--study-paper); font: inherit; cursor: pointer;
}
.xv-display-hint, .xv-display-status { margin: 8px 0; color: var(--study-muted); }
.xv-display-status:empty { display: none; }
.xv-display-panel :is(button, input, select):focus-visible, .xv-display-toggle:focus-visible {
  outline: 3px solid var(--study-accent); outline-offset: -3px;
}
.xv-shell[data-xv-order="reading"] > .xv-study .xv-study-panel { max-height: min(55dvh, 36rem); overflow: auto; }

.xv-shell[data-xv-font] .xv-board-inner { font-size: calc(1em * var(--xv-reading-scale)); }
.xv-shell[data-xv-font] .xv-captions { font-size: calc(clamp(15px, 2.1vw, 18px) * var(--xv-reading-scale)); }
.xv-shell[data-xv-font] .xv-pause-prompt { font-size: calc(13px * var(--xv-reading-scale)); }
.xv-shell[data-xv-font] .xv-pause-title { font-size: calc(15px * var(--xv-reading-scale)); }
.xv-shell[data-xv-font] .xv-study { font-size: calc(15px * var(--xv-reading-scale)); }
.xv-shell[data-xv-font] .xv-study-button, .xv-shell[data-xv-font] .xv-study-select { font-size: 1em; }
.xv-shell[data-xv-font] .xv-study-heading { font-size: 1.135em; }
.xv-shell[data-xv-font] .xv-study-phrase { font-size: calc(clamp(18px, 3.2vw, 23px) * var(--xv-reading-scale)); }
.xv-shell[data-xv-font] .xv-study-note-input { font-size: 1.067em; }
.xv-shell[data-xv-font] :is(.xv-study-context, .xv-study-card-time, .xv-study-time, .xv-study-count) { font-size: .867em; }
.xv-shell[data-xv-font] .xv-study[data-layout="transcript"] .xv-study-entry .xv-study-button { font-size: 1.135em; }
.xv-shell[data-xv-font] :is(.xv-display-toggle, .xv-display-reset, .xv-display-hint, .xv-display-status) { font-size: .934em; }
.xv-shell[data-xv-font] :is(.xv-assistant-input, .xv-assistant-turn) { font-size: calc(16px * var(--xv-reading-scale)); }

.xv-shell:is([data-xv-palette="paper"], [data-xv-palette="night"]) > .xv-study {
  --study-paper: var(--xv-surface); --study-ink: var(--xv-ink); --study-muted: var(--xv-muted);
  --study-line: var(--xv-line); --study-accent: var(--xv-accent);
}
.xv-shell[data-xv-custom-accent] > .xv-study { --study-accent: var(--xv-accent); }
.xv-shell:is([data-xv-palette="paper"], [data-xv-palette="night"]) .xv-study :is(.xv-study-button, .xv-study-card, .xv-study-note-input) {
  background-color: var(--xv-surface); color: var(--xv-ink);
}
.xv-shell:is([data-xv-palette="paper"], [data-xv-palette="night"]) .xv-study[data-layout] .xv-study-entry [aria-current] {
  background: color-mix(in srgb, var(--xv-accent) 13%, var(--xv-surface));
}
.xv-shell:is([data-xv-custom-accent], [data-xv-palette="paper"], [data-xv-palette="night"])
  .xv-study :is(.xv-study-card-actions button:nth-child(2), .xv-study-note-form > button) {
  color: var(--xv-on-accent); background: var(--xv-accent); border-color: var(--xv-accent);
}
.xv-shell:is([data-xv-palette="paper"], [data-xv-palette="night"])
  :is(.xv-player .xv-chrome, .xv-player .xv-captions:not(:empty), .xv-board-item, .xv-assistant, .xv-assistant .xv-assistant-input, .xv-assistant button) {
  color: var(--xv-ink); background: var(--xv-surface); border-color: var(--xv-line); text-shadow: none;
}
.xv-shell:is([data-xv-palette="paper"], [data-xv-palette="night"]) .xv-player .xv-chrome :is(button, .xv-elapsed) { color: var(--xv-ink); }
.xv-shell:is([data-xv-palette="paper"], [data-xv-palette="night"]) .xv-assistant-footer { color: var(--xv-muted); }
.xv-shell:is([data-xv-palette="paper"], [data-xv-palette="night"]) .xv-board .xv-hl { color: var(--xv-on-accent); background: var(--xv-accent); }
.xv-shell[data-xv-palette="night"] :is(.xv-study, .xv-chrome, .xv-assistant) { color-scheme: dark; }
.xv-shell:is([data-xv-custom-accent], [data-xv-palette="paper"], [data-xv-palette="night"]) .xv-player .xv-scrubber { accent-color: var(--xv-accent); }
`;
