export interface LessonIntroduction {
  title: string;
  readUrl?: string;
}

export interface StartScreenActions {
  onStart: () => void;
  onRetry: () => void;
}

/** Framework-owned arrival screen shown until narration is ready and started. */
export class StartScreen {
  readonly el: HTMLElement;
  private button: HTMLButtonElement;
  private status: HTMLElement;
  private spinner: HTMLElement;
  private action: "start" | "retry" = "start";

  constructor(introduction: LessonIntroduction, actions: StartScreenActions) {
    this.el = div("xv-start-screen");
    this.el.setAttribute("aria-label", "학습 시작");

    const content = div("xv-start-content");

    const title = document.createElement("h1");
    title.className = "xv-start-title";
    title.textContent = introduction.title;

    const interactive = document.createElement("p");
    interactive.className = "xv-start-interactive";
    interactive.textContent = "장면을 직접 조작해 보세요. 방금 본 설명은 5초씩 되짚을 수 있습니다.";

    const controls = div("xv-start-controls");
    const live = div("xv-start-status");
    live.setAttribute("role", "status");
    live.setAttribute("aria-live", "polite");
    this.spinner = div("xv-loading-spinner");
    this.spinner.setAttribute("aria-hidden", "true");
    this.status = document.createElement("span");
    live.append(this.spinner, this.status);

    this.button = document.createElement("button");
    this.button.type = "button";
    this.button.className = "xv-start-button";
    this.button.onclick = () => {
      if (this.action === "retry") actions.onRetry();
      else actions.onStart();
    };

    controls.append(live, this.button);
    content.append(title, interactive, controls);
    if (introduction.readUrl) {
      const read = document.createElement("a");
      read.className = "xv-start-read";
      read.href = introduction.readUrl;
      read.textContent = "글로 읽기";
      content.append(read);
    }
    this.el.append(content);
    this.setLoading();
  }

  setLoading(): void {
    this.el.dataset.state = "loading";
    this.action = "start";
    this.status.textContent = "해설을 불러오는 중…";
    this.spinner.hidden = false;
    this.button.textContent = "불러오는 중…";
    this.button.disabled = true;
  }

  setReady(): void {
    this.el.dataset.state = "ready";
    this.action = "start";
    this.status.textContent = "준비 완료";
    this.spinner.hidden = true;
    this.button.textContent = "학습 시작";
    this.button.disabled = false;
  }

  setStarting(): void {
    this.el.dataset.state = "starting";
    this.status.textContent = "시작하는 중…";
    this.spinner.hidden = false;
    this.button.textContent = "시작하는 중…";
    this.button.disabled = true;
  }

  setFailed(message: string, action: "start" | "retry" = "retry"): void {
    this.el.dataset.state = "failed";
    this.action = action;
    this.status.textContent = message;
    this.spinner.hidden = true;
    this.button.textContent = "다시 시도";
    this.button.disabled = false;
  }
}

function div(className: string): HTMLDivElement {
  const element = document.createElement("div");
  element.className = className;
  return element;
}
