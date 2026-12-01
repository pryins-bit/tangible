export const STYLE = `
.ko-circle-player {
  --ko-ink: #f0f3f7; --ko-muted: #a9b6c3; --ko-paper: #050609;
  --ko-accent: #55a7ff; --ko-y: #55d6a1; --ko-red: #ff8169;
  --ko-size: var(--xv-reading-scale, 1);
  background: var(--ko-paper); color: var(--ko-ink);
}
:is([data-xv-palette="paper"], [data-xv-palette="night"]) .ko-circle-player {
  --ko-ink: var(--xv-ink); --ko-muted: var(--xv-muted);
  --ko-paper: var(--xv-surface); --ko-accent: var(--xv-accent);
}
[data-xv-palette="paper"] .ko-circle-player { --ko-red: #b23625; --ko-y: #387358; }
[data-xv-palette="night"] .ko-circle-player { --ko-red: #ff937e; --ko-y: #8adfbb; }
[data-xv-palette="original"][data-xv-custom-accent] .ko-circle-player {
  --ko-accent: color-mix(in srgb, var(--xv-accent), white 56%);
}
.ko-circle-player .xv-chrome {
  background: var(--ko-paper); color: var(--ko-ink);
  border-top: 1px solid color-mix(in srgb, var(--ko-muted) 28%, var(--ko-paper));
}
.ko-circle-player .xv-chrome :is(button, .xv-elapsed) { color: var(--ko-ink); }
.ko-circle-player .xv-scrubber { accent-color: var(--ko-accent); }
.ko-circle-scene { position: absolute; inset: 0; font: 500 16px/1.4 system-ui, sans-serif; color: var(--ko-ink); }
.ko-circle-scene h1 {
  position: absolute; top: 4%; left: 5%; margin: 0;
  font-size: calc(clamp(19px, 2.5vw, 29px) * var(--ko-size)); line-height: 1.2;
}
.ko-circle-plot { position: absolute; left: 3%; top: 12%; width: 57%; height: 66%; }
.ko-circle-player > canvas { cursor: grab; }
.ko-circle-player > canvas:active { cursor: grabbing; }
.ko-circle-plot [hidden] { display: none; }
.ko-circle-plot .axes { stroke: var(--ko-muted); stroke-opacity: .65; stroke-width: 1; }
.ko-circle-plot .orbit, .ko-circle-plot .radius { stroke: var(--ko-ink); stroke-width: 1.7; }
.ko-circle-plot .reference-height { stroke: var(--ko-muted); stroke-dasharray: 3 4; stroke-width: 1.6; }
.ko-circle-plot .reference { stroke: var(--ko-muted); stroke-width: 2; }
.ko-circle-plot .point { stroke: var(--ko-paper); stroke-width: 1.4; fill: var(--ko-red); }
.ko-circle-plot .projection { stroke: var(--ko-accent); stroke-dasharray: 3 3; stroke-width: 1.7; }
.ko-circle-plot .cosine { stroke: var(--ko-accent); stroke-width: 4; }
.ko-circle-plot .angle-arc { stroke: var(--ko-muted); stroke-width: 1.1; }
.ko-circle-plot .sine { stroke: var(--ko-y); stroke-width: 3; }
.ko-circle-plot .plot-labels {
  fill: var(--ko-ink); font: 600 calc(13px * var(--ko-size))/1 system-ui, sans-serif;
  paint-order: stroke; stroke: var(--ko-paper); stroke-width: 3.5; stroke-linejoin: round;
}
.ko-circle-plot .cos-label { fill: var(--ko-accent); }
.ko-circle-controls {
  position: absolute; right: 4%; top: 35%; width: 32%; pointer-events: auto;
  font-size: calc(15px * var(--ko-size)); line-height: 1.35;
}
.ko-circle-controls output { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 12px; font-variant-numeric: tabular-nums; }
.ko-circle-controls .angle { font-size: 1.4em; font-weight: 750; letter-spacing: -.035em; }
.ko-circle-controls .coordinates { font-weight: 650; }
.ko-circle-controls .coordinate-bars {
  flex: 1 0 100%; display: grid; grid-template-columns: 1em 1fr; align-items: center; gap: .3em .7em;
  margin: .5em 0; color: var(--ko-muted); font: 600 .95em/1.15 ui-monospace, monospace;
}
.ko-circle-controls .ruler { position: relative; height: .5em; background: color-mix(in srgb, var(--ko-muted) 20%, var(--ko-paper)); }
.ko-circle-controls .ruler::after { position: absolute; left: 50%; top: -.23em; bottom: -.23em; width: 1px; background: var(--ko-ink); content: ""; }
.ko-circle-controls .ruler i { position: absolute; inset-block: 0; background: var(--ko-accent); }
.ko-circle-controls .ruler .y-bar { background: var(--ko-y); }
.ko-circle-controls label { display: flex; align-items: center; gap: .6em; white-space: nowrap; }
.ko-circle-controls input { flex: 1; min-width: 44px; width: 100%; height: 44px; margin: 0; accent-color: var(--ko-accent); }
.ko-circle-controls input:focus-visible { outline: 2px solid var(--ko-accent); outline-offset: 1px; }
.ko-circle-controls p { margin: 0; color: var(--ko-muted); font-size: .92em; word-break: keep-all; }
.ko-circle-player > .xv-board { top: 4%; right: 4%; width: 32%; height: 26%; padding: 0; color: var(--ko-ink); }
.ko-circle-player > .xv-captions { color: var(--ko-ink); text-shadow: none; }

@media (max-width: 900px) and (orientation: portrait) {
  .xv-shell:not(.xv-export):has(.ko-circle-player) {
    --xv-scene-height: calc(clamp(416px, 106vw, 585px) + (var(--xv-reading-scale, 1) - 1) * 135px);
  }
  .xv-shell:not(.xv-export) .ko-circle-scene {
    box-sizing: border-box; display: grid; grid-template-rows: auto minmax(0, 1fr) auto;
    padding: 12px clamp(14px, 5vw, 32px) 8px; gap: 3px;
  }
  .xv-shell:not(.xv-export) .ko-circle-scene h1,
  .xv-shell:not(.xv-export) .ko-circle-plot,
  .xv-shell:not(.xv-export) .ko-circle-controls { position: static; width: 100%; }
  .ko-circle-controls .coordinate-bars { display: none; }
  .xv-shell:not(.xv-export) .ko-circle-plot { height: 100%; min-height: 0; }
}
@media (max-height: 500px) and (orientation: landscape) {
  .ko-circle-scene h1 { top: 2%; }
  .ko-circle-plot { top: 13%; height: 57%; }
  .ko-circle-controls .coordinate-bars { display: none; }
  .ko-circle-controls { top: 26%; right: 3%; width: 37%; }
  .ko-circle-player > .xv-board { top: 2%; right: 3%; width: 37%; height: 22%; }
}
`;
