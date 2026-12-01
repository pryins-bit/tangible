// A learner's display preferences belong to the browser, independently of lesson time.
import { studyElement } from "./study-layouts-dom.js";

const FONT_SIZES = { standard: "기본", large: "크게", largest: "아주 크게" };
const PALETTES = { original: "기본", paper: "종이", night: "야간" };
const ORDERS = { scene: "장면 먼저", reading: "읽기 먼저" };
const NAVIGATION = { time: "5초", step: "설명 단위" };
const SCALE = { standard: 1, large: 1.25, largest: 1.5 };
const COLORS = {
  original: { surface: "#ffffff", ink: "#1d2936", muted: "#526474", line: "#cbd5da", accent: "#125565" },
  paper: { surface: "#fbf5e7", ink: "#352f24", muted: "#635846", line: "#c8bba2", accent: "#79521f" },
  night: { surface: "#18222d", ink: "#f0f3f6", muted: "#b9c9d9", line: "#60778c", accent: "#80c7c0" },
} as const;

interface Preferences {
  font: keyof typeof FONT_SIZES;
  palette: keyof typeof PALETTES;
  order: keyof typeof ORDERS;
  accent: string | null;
  navigation: keyof typeof NAVIGATION;
}
const DEFAULTS: Preferences = { font: "standard", palette: "original", order: "scene", accent: null, navigation: "time" };
const STORAGE_KEY = "tangible.display.v1";
let nextId = 0;

function member<T extends object>(choices: T, value: unknown, fallback: keyof T): keyof T {
  return typeof value === "string" && Object.hasOwn(choices, value) ? value as keyof T : fallback;
}

function readPreferences(): Preferences {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    if (!data || typeof data !== "object") return { ...DEFAULTS };
    return {
      font: member(FONT_SIZES, data.font, DEFAULTS.font),
      palette: member(PALETTES, data.palette, DEFAULTS.palette),
      order: member(ORDERS, data.order, DEFAULTS.order),
      navigation: member(NAVIGATION, data.navigation, DEFAULTS.navigation),
      accent: typeof data.accent === "string" && /^#[0-9a-f]{6}$/i.test(data.accent) ? data.accent : null,
    };
  } catch {
    // A private or sandboxed page may have no storage; the current tab still works.
    return { ...DEFAULTS };
  }
}

function rgb(hex: string): number[] {
  return [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
}

function luminance(channels: number[]): number {
  const linear = channels.map((channel) => {
    const s = channel / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * linear[0]! + 0.7152 * linear[1]! + 0.0722 * linear[2]!;
}

function contrast(a: number, b: number): number {
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** Move a chosen color toward black or white only as far as readable text needs. */
function readableAccent(hex: string, surface: string): { accent: string; foreground: string } {
  const original = rgb(hex);
  const background = luminance(rgb(surface));
  const towards = contrast(0, background) > contrast(1, background) ? 0 : 255;
  let channels = original;
  for (let step = 1; step <= 20 && contrast(luminance(channels), background) < 5; step++) {
    channels = original.map((c) => Math.round(c + (towards - c) * step / 20));
  }
  const light = luminance(channels);
  return {
    accent: "#" + channels.map((c) => c.toString(16).padStart(2, "0")).join(""),
    foreground: contrast(0, light) > contrast(1, light) ? "#000000" : "#ffffff",
  };
}

function choice<T extends string>(label: string, options: Record<T, string>, onChange: (key: T) => void) {
  const field = studyElement("label", "xv-display-field");
  const select = document.createElement("select");
  select.setAttribute("aria-label", label);
  field.append(studyElement("span", "", label), select);
  for (const key of Object.keys(options) as T[]) select.add(new Option(options[key], key));
  select.onchange = () => onChange(select.value as T);
  return { field, select };
}

export class DisplaySettings {
  readonly toggle = studyElement("button", "xv-display-toggle", "화면 설정");
  readonly panel = studyElement("section", "xv-display-panel");
  onNavigationChange?: (enabled: boolean) => void;
  private prefs = readPreferences();
  private font = choice("글자 크기", FONT_SIZES, (font) => this.change({ font }));
  private palette = choice("화면 색상", PALETTES, (palette) => this.change({ palette }));
  private order = choice("읽기 순서", ORDERS, (order) => this.change({ order }));
  private navigation = choice("이동 단위", NAVIGATION, (navigation) => this.change({ navigation }));
  private color = document.createElement("input");
  private status = studyElement("p", "xv-display-status");
  private study?: HTMLElement;

  constructor(private shell: HTMLElement) {
    this.toggle.type = "button";
    this.panel.id = "xv-display-panel-" + ++nextId;
    this.toggle.setAttribute("aria-controls", this.panel.id);
    this.toggle.setAttribute("aria-expanded", "false");
    this.panel.setAttribute("aria-label", "화면 설정");
    this.panel.hidden = true;
    this.toggle.onclick = () => this.open(this.panel.hidden);
    this.panel.onkeydown = (event) => {
      if (event.key === "Escape") {
        this.open(false);
        this.toggle.focus();
      }
    };

    const colorField = studyElement("label", "xv-display-field");
    this.color.type = "color";
    this.color.setAttribute("aria-label", "강조색");
    const updateAccent = () => {
      if (this.color.value !== this.prefs.accent) this.change({ accent: this.color.value });
    };
    this.color.oninput = updateAccent;
    this.color.onchange = updateAccent;
    colorField.append(studyElement("span", "", "강조색"), this.color);
    const fields = studyElement("div", "xv-display-fields");
    fields.append(this.font.field, this.palette.field, colorField, this.order.field, this.navigation.field);
    const reset = studyElement("button", "xv-display-reset", "기본값 복원");
    reset.type = "button";
    reset.onclick = () => this.change({ ...DEFAULTS }, true);
    const hint = studyElement("p", "xv-display-hint", "글자와 색은 자막·학습 도구에 적용됩니다. 장면은 수업에 따라 달라지며 강조색 밝기는 자동 조정됩니다.");
    this.status.setAttribute("role", "status");
    this.panel.append(fields, hint, reset, this.status);
    this.apply();
  }

  get stepNavigation(): boolean {
    return !this.navigation.select.disabled && this.prefs.navigation === "step";
  }

  setStepNavigationAvailable(available: boolean): void {
    this.navigation.select.disabled = !available;
    this.navigation.field.hidden = !available;
  }

  attachStudy(study: HTMLElement): void {
    this.study = study;
    this.placeStudy();
  }

  private open(visible: boolean): void {
    this.panel.hidden = !visible;
    this.toggle.setAttribute("aria-expanded", String(visible));
  }

  private placeStudy(): void {
    const study = this.study;
    if (!study) return;
    const readingFirst = this.prefs.order === "reading";
    if (readingFirst ? this.shell.firstElementChild === study : this.shell.lastElementChild === study) return;
    // Move only the reading panel. Moving a playing media element would interrupt playback.
    const focused = document.activeElement;
    this.shell.insertBefore(study, readingFirst ? this.shell.firstElementChild : null);
    if (focused instanceof HTMLElement && study.contains(focused)) focused.focus();
  }

  private change(patch: Partial<Preferences>, reset = false): void {
    const previousNavigation = this.stepNavigation;
    this.prefs = { ...this.prefs, ...patch };
    this.apply();
    if (this.stepNavigation !== previousNavigation) this.onNavigationChange?.(this.stepNavigation);
    try {
      if (reset) localStorage.removeItem(STORAGE_KEY);
      else localStorage.setItem(STORAGE_KEY, JSON.stringify(this.prefs));
      this.status.textContent = reset ? "기본값을 복원했습니다." : "";
    } catch {
      this.status.textContent = "이 탭에만 적용됩니다.";
    }
  }

  private apply(): void {
    const { font, palette, order, accent } = this.prefs;
    const colors = COLORS[palette];
    this.font.select.value = font;
    this.palette.select.value = palette;
    this.order.select.value = order;
    this.navigation.select.value = this.prefs.navigation;
    this.color.value = accent ?? colors.accent;
    const adjusted = readableAccent(this.color.value, colors.surface);
    this.shell.dataset.xvFont = font;
    this.shell.dataset.xvPalette = palette;
    this.shell.dataset.xvOrder = order;
    this.shell.dataset.xvNavigation = this.prefs.navigation;
    this.shell.toggleAttribute("data-xv-custom-accent", accent !== null);
    this.shell.style.setProperty("--xv-reading-scale", String(SCALE[font]));
    const tokens = { ...colors, accent: adjusted.accent, "on-accent": adjusted.foreground };
    for (const [key, value] of Object.entries(tokens)) this.shell.style.setProperty("--xv-" + key, value);
    this.placeStudy();
    this.shell.dispatchEvent(new CustomEvent("xv:appearancechange", { bubbles: true, detail: { ...this.prefs } }));
  }
}
