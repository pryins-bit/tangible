import type { Schema } from "@tangible/core";
import type { SceneModule } from "@tangible/player";
import { pointOnCircle, schema as circleSchema } from "../../unit-circle/scenes/scene.js";
import { STYLE } from "./style.js";

const degree = Math.PI / 180;
const radius = 100;
export const constants = { A30: 30 * degree, A60: 60 * degree, A120: 120 * degree, A150: 150 * degree, A240: 240 * degree };

export const schema: Schema = {
  ...circleSchema,
  theta: { ...circleSchema.theta!, default: constants.A30, label: "현재점의 각도 (라디안)" },
  referenceAngle: { ...circleSchema.theta!, default: constants.A30, label: "비교할 기준점의 각도 (라디안)" },
};

const MARKUP = `
  <h1>단위원 위의 두 점</h1>
  <svg viewBox="-128 -119 256 238" aria-hidden="true" class="ko-circle-plot">
    <g fill="none" stroke-linecap="round">
      <path class="axes" d="M -118 0 H 118 M 0 -111 V 111"/>
      <circle class="orbit" cx="0" cy="0" r="100"/>
      <path class="reference-height"/>
      <path class="projection"/>
      <path class="cosine"/>
      <path class="sine"/>
      <path class="radius"/>
      <path class="angle-arc"/>
      <circle class="reference" r="9.5"/>
      <circle class="point" r="5.8"/>
    </g>
    <g class="plot-labels">
      <text x="115" y="19" text-anchor="middle">x</text>
      <text x="9" y="-104">y</text>
      <text class="theta-label" text-anchor="middle">θ</text>
      <text class="cos-label" text-anchor="middle">cos θ</text>
    </g>
  </svg>
  <div class="trig-controls ko-circle-controls">
    <output aria-live="off">
      <strong class="angle"></strong>
      <span class="coordinates"></span>
      <span class="coordinate-bars" aria-hidden="true">
        <span>x</span><span class="ruler"><i class="x-bar"></i></span>
        <span>y</span><span class="ruler"><i class="y-bar"></i></span>
      </span>
    </output>
    <label>현재 각도<input type="range" min="0" max="360" step="1" aria-label="현재 각도"></label>
    <p class="reference-key"></p>
  </div>`;

export const scene: SceneModule = {
  schema, constants,
  create(ctx) {
    const root = document.createElement("section");
    root.className = "trig-scene ko-circle-scene";
    root.innerHTML = MARKUP;
    const style = document.createElement("style");
    style.textContent = STYLE;
    const player = ctx.overlay.parentElement!;
    player.classList.add("ko-circle-player");
    ctx.overlay.append(style, root);
    ctx.canvas.setAttribute("role", "img");
    ctx.canvas.setAttribute("aria-label", "단위원 위의 빨간 점은 현재점, 빈 원은 기준점입니다. 가로 점선은 기준점의 높이입니다. 각도 슬라이더로 점을 움직일 수 있습니다.");

    const slider = root.querySelector("input")!;
    const changeAngle = () => ctx.write("theta", Number(slider.value) * degree);
    slider.addEventListener("input", changeAngle);

    const plot = root.querySelector("svg")!;
    const point = plot.querySelector(".point")!;
    const reference = plot.querySelector(".reference")!;
    const referenceHeight = plot.querySelector(".reference-height")!;
    const projection = plot.querySelector(".projection")!;
    const cosine = plot.querySelector(".cosine")!;
    const sine = plot.querySelector(".sine")!;
    const spoke = plot.querySelector(".radius")!;
    const arc = plot.querySelector(".angle-arc")!;
    const thetaLabel = plot.querySelector(".theta-label")!;
    const cosLabel = plot.querySelector(".cos-label")!;
    const angleOutput = root.querySelector(".angle")!;
    const coordinates = root.querySelector(".coordinates")!;
    const key = root.querySelector(".reference-key")!;
    const xBar = root.querySelector<HTMLElement>(".x-bar")!;
    const yBar = root.querySelector<HTMLElement>(".y-bar")!;

    // The player reports backing pixels. SVG's own matrix includes its letterboxing and the browser's zoom.
    const plotPoint = (px: number, py: number) => {
      const box = ctx.canvas.getBoundingClientRect();
      const display = new DOMPoint(box.left + px * box.width / ctx.canvas.width, box.top + py * box.height / ctx.canvas.height);
      const transform = plot.getScreenCTM()!;
      return { point: display.matrixTransform(transform.inverse()), scale: transform.a };
    };

    // Clip the transparent interaction canvas to the rim. A swipe elsewhere still scrolls the page.
    const previousClip = ctx.canvas.style.clipPath;
    const resize = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(() => {
      const transform = plot.getScreenCTM();
      if (!transform) return;
      const box = ctx.canvas.getBoundingClientRect();
      const cx = transform.e - box.left, cy = transform.f - box.top;
      const r = radius * transform.a;
      const outer = r + 22, inner = Math.max(0, r - 22);
      const ring = (a: number, sweep: number) =>
        `M ${cx - a} ${cy} a ${a} ${a} 0 1 ${sweep} ${2 * a} 0 a ${a} ${a} 0 1 ${sweep} ${-2 * a} 0 Z`;
      ctx.canvas.style.clipPath = `path("${ring(outer, 1)} ${ring(inner, 0)}")`;
    });
    resize?.observe(plot);
    resize?.observe(ctx.canvas);

    // SVG styling follows appearance changes in CSS; only a new mathematical state needs DOM writes.
    let previous = "";
    return {
      render(state) {
        const signature = [state.theta, state.referenceAngle, state["show.projection"], state["show.thetaLabel"], state["show.cosLabel"]].join("|");
        if (signature === previous) return;
        previous = signature;
        const theta = Number(state.theta), baseAngle = Number(state.referenceAngle);
        const sample = pointOnCircle(theta), base = pointOnCircle(baseAngle);
        const x = radius * sample.x, y = -radius * sample.y;
        const bx = radius * base.x, by = -radius * base.y;
        setPoint(point, x, y);
        setPoint(reference, bx, by);
        referenceHeight.setAttribute("d", `M ${-radius} ${by} H ${radius}`);
        spoke.setAttribute("d", `M 0 0 L ${x} ${y}`);
        projection.setAttribute("d", `M ${x} ${y} V 0`);
        cosine.setAttribute("d", `M 0 0 H ${x}`);
        sine.setAttribute("d", `M 0 0 V ${y}`);
        const showProjection = Boolean(state["show.projection"]);
        projection.toggleAttribute("hidden", !showProjection);
        cosine.toggleAttribute("hidden", !showProjection);
        sine.toggleAttribute("hidden", !showProjection);
        const middle = pointOnCircle(theta / 2);
        // Each arc covers at most a half-turn, so the sweep still works at 180° and 360°.
        arc.setAttribute("d", `M 20 0 A 20 20 0 0 0 ${20 * middle.x} ${-20 * middle.y} A 20 20 0 0 0 ${20 * sample.x} ${-20 * sample.y}`);
        arc.toggleAttribute("hidden", !state["show.thetaLabel"]);
        thetaLabel.toggleAttribute("hidden", !state["show.thetaLabel"]);
        cosLabel.toggleAttribute("hidden", !state["show.cosLabel"]);
        thetaLabel.setAttribute("x", String(28 * middle.x));
        thetaLabel.setAttribute("y", String(-28 * middle.y - 5));
        cosLabel.setAttribute("x", String(x / 2));
        cosLabel.setAttribute("y", "20");

        const angle = String(Math.round(theta / degree));
        const position = `x = ${coordinate(sample.x)} · y = ${coordinate(sample.y)}`;
        if (angleOutput.textContent !== angle + "°" || coordinates.textContent !== position) {
          slider.value = angle;
          angleOutput.textContent = angle + "°";
          coordinates.textContent = position;
          for (const [bar, value] of [[xBar, sample.x], [yBar, sample.y]] as const) {
            bar.style.left = `${50 + 50 * Math.min(value, 0)}%`;
            bar.style.width = `${50 * Math.abs(value)}%`;
          }
          slider.setAttribute("aria-valuetext", angle + "° · " + position);
        }
        const guide = `점을 끌어 빈 원(${Math.round(baseAngle / degree)}°)과 높이를 비교하세요.`;
        if (key.textContent !== guide) key.textContent = guide;
      },
      handles: () => [{
        id: "point", params: ["theta"],
        hitTest(px, py) {
          const { point: pointer, scale } = plotPoint(px, py);
          return Math.abs(Math.hypot(pointer.x, pointer.y) - radius) * scale <= 22;
        },
        onDrag(px, py) {
          const { point: pointer } = plotPoint(px, py);
          return { theta: (Math.atan2(-pointer.y, pointer.x) + 2 * Math.PI) % (2 * Math.PI) };
        },
      }],
      dispose() {
        resize?.disconnect();
        ctx.canvas.style.clipPath = previousClip;
        slider.removeEventListener("input", changeAngle);
        root.remove();
        style.remove();
        player.classList.remove("ko-circle-player");
      },
    };
  },
};

function coordinate(value: number): string {
  return (Math.abs(value) < 0.005 ? 0 : value).toFixed(2);
}

function setPoint(element: Element, x: number, y: number) {
  element.setAttribute("cx", String(x));
  element.setAttribute("cy", String(y));
}
