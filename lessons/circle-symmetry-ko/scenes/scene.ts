import type { Schema } from "@tangible/core";
import type { SceneModule } from "@tangible/player";
import { circleGeometry, pointOnCircle, scene as circle, schema as circleSchema } from "../../unit-circle/scenes/scene.js";

const degree = Math.PI / 180;
export const constants = { A30: 30 * degree, A60: 60 * degree, A120: 120 * degree, A150: 150 * degree, A240: 240 * degree };

export const schema: Schema = {
  ...circleSchema,
  theta: { ...circleSchema.theta!, default: constants.A30, label: "현재점의 각도 (라디안)" },
  referenceAngle: { ...circleSchema.theta!, default: constants.A30, label: "비교할 기준점의 각도 (라디안)" },
};

export const scene: SceneModule = {
  schema,
  constants,
  create(ctx) {
    // Retain the shared drawing, drag handle and accessible range input.
    const base = circle.create(ctx);
    const root = ctx.overlay.querySelector<HTMLElement>(".trig-scene")!;
    root.querySelector("header p")!.remove();
    root.querySelector("h1")!.textContent = "단위원 위의 두 점";
    const label = root.querySelector("label")!;
    label.firstChild!.textContent = "현재 각도";
    const slider = root.querySelector("input")!;
    slider.step = String(degree);
    slider.setAttribute("aria-label", "현재 각도");
    const output = document.createElement("output");
    output.setAttribute("aria-live", "off");
    root.querySelector("output")!.replaceWith(output);
    const legend = root.querySelector<HTMLElement>(".trig-controls p")!;
    ctx.canvas.setAttribute("aria-label", "단위원 위에 현재점과 빈 원인 기준점이 있습니다. 가로 점선은 기준점의 높이를 보여 줍니다.");
    const style = document.createElement("style");
    style.textContent = `
      .trig-scene .trig-controls { top: 42%; }
      .trig-scene .trig-controls output { font-weight: 650; line-height: 1.5; white-space: pre-line; }
      @media (max-width: 900px) and (orientation: portrait) {
        .trig-scene .trig-controls { top: auto; bottom: 3%; left: 5%; right: 5%; width: auto; }
        .trig-scene .trig-controls p { margin: 2px 0; }
        .trig-scene .trig-controls output { white-space: normal; }
      }
    `;
    ctx.overlay.append(style);
    const g = ctx.canvas.getContext("2d")!;
    return {
      render(state, frame) {
        base.render(state, frame);
        const theta = Number(state.theta);
        const reference = Number(state.referenceAngle);
        const { cx, cy, radius, scale } = circleGeometry(ctx);
        const anchor = pointOnCircle(reference);
        const x = cx + radius * anchor.x;
        const y = cy - radius * anchor.y;
        g.save();
        g.strokeStyle = "#536974";
        g.lineWidth = 1.5 * scale;
        g.setLineDash([3 * scale, 4 * scale]);
        g.beginPath(); g.moveTo(cx - radius, y); g.lineTo(cx + radius, y); g.stroke();
        g.setLineDash([]);
        g.beginPath(); g.arc(x, y, 11 * scale, 0, 2 * Math.PI); g.stroke();
        g.restore();

        const point = pointOnCircle(theta);
        const angle = String(Math.round(theta / degree));
        const position = `${angle}° · x = ${coordinate(point.x)} · y = ${coordinate(point.y)}`;
        if (output.textContent !== position) {
          output.textContent = position;
          slider.setAttribute("aria-valuetext", position);
        }
        const guide = `빈 원은 ${Math.round(reference / degree)}° 기준점입니다. 점선에서 두 점의 높이를 비교하세요.`;
        if (legend.textContent !== guide) legend.textContent = guide;
      },
      handles: () => base.handles(),
      dispose() { style.remove(); base.dispose(); },
    };
  },
};

function coordinate(value: number): string {
  return (Math.abs(value) < 0.005 ? 0 : value).toFixed(2);
}
