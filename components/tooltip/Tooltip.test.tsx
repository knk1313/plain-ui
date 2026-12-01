import { act, fireEvent, render, screen } from "@testing-library/react";
import { PencilIcon } from "lucide-react";
import { Button } from "../button/Button.js";
import { Tooltip } from "./Tooltip.js";

// jsdom は Popover API を持たない（[popover] を隠す既定のスタイルだけを持つ）。
// 開閉と toggle イベント、開いている間の表示だけを、最小の形で補う（Menu のテストと同じ形）
const openPopovers = new WeakSet<HTMLElement>();
const style = document.createElement("style");
style.textContent = "[data-popover-open] { display: block !important; }";

function dispatchToggle(el: HTMLElement, type: "beforetoggle" | "toggle", newState: "open" | "closed") {
  el.dispatchEvent(Object.assign(new Event(type), { newState, oldState: newState === "open" ? "closed" : "open" }));
}

function showPopover(this: HTMLElement) {
  if (openPopovers.has(this)) throw new DOMException("すでに開いている", "InvalidStateError");
  dispatchToggle(this, "beforetoggle", "open");
  openPopovers.add(this);
  this.setAttribute("data-popover-open", "");
  dispatchToggle(this, "toggle", "open");
}

function hidePopover(this: HTMLElement) {
  if (!openPopovers.has(this)) return;
  dispatchToggle(this, "beforetoggle", "closed");
  openPopovers.delete(this);
  this.removeAttribute("data-popover-open");
  dispatchToggle(this, "toggle", "closed");
}

const original = {
  showPopover: HTMLElement.prototype.showPopover,
  hidePopover: HTMLElement.prototype.hidePopover,
};

beforeAll(() => {
  Object.assign(HTMLElement.prototype, { showPopover, hidePopover });
  document.head.append(style);
});

afterAll(() => {
  Object.assign(HTMLElement.prototype, original);
  style.remove();
});

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function renderTooltip() {
  render(
    <>
      <Tooltip content="タイトルを変更する">
        <Button variant="ghost" size="icon" aria-label="タイトルを変更する"><PencilIcon aria-hidden="true" className="size-4" /></Button>
      </Tooltip>
      <button type="button">次の操作</button>
    </>,
  );
  return screen.getByRole("button", { name: "タイトルを変更する" });
}

function tooltip() {
  return document.querySelector<HTMLElement>('[role="tooltip"]')!;
}

function isOpen() {
  return openPopovers.has(tooltip());
}

function wait(ms: number) {
  act(() => vi.advanceTimersByTime(ms));
}

describe("Tooltip", () => {
  it("対象を aria-describedby でツールチップと結び、popover=manual で出す", () => {
    const button = renderTooltip();
    expect(tooltip().getAttribute("popover")).toBe("manual");
    expect(button.getAttribute("aria-describedby")).toBe(tooltip().id);
    expect(tooltip().textContent).toBe("タイトルを変更する");
  });

  it("使う側の aria-describedby とイベントを残す", () => {
    const onFocus = vi.fn();
    render(
      <Tooltip content="共有する">
        <Button aria-describedby="hint" onFocus={onFocus}>共有</Button>
      </Tooltip>,
    );
    const button = screen.getByRole("button", { name: "共有" });
    expect(button.getAttribute("aria-describedby")).toBe(`hint ${tooltip().id}`);
    act(() => button.focus());
    expect(onFocus).toHaveBeenCalledOnce();
  });

  it("マウスを乗せてから0.5秒後に出し、離してから0.1秒後に消す", () => {
    const button = renderTooltip();
    fireEvent.pointerEnter(button, { pointerType: "mouse" });
    wait(499);
    expect(isOpen()).toBe(false);
    wait(1);
    expect(isOpen()).toBe(true);
    fireEvent.pointerLeave(button, { pointerType: "mouse" });
    wait(99);
    expect(isOpen()).toBe(true);
    wait(1);
    expect(isOpen()).toBe(false);
  });

  it("0.5秒より前にマウスを離したら出さない", () => {
    const button = renderTooltip();
    fireEvent.pointerEnter(button, { pointerType: "mouse" });
    wait(300);
    fireEvent.pointerLeave(button, { pointerType: "mouse" });
    wait(1000);
    expect(isOpen()).toBe(false);
  });

  it("ツールチップの上へマウスを移しても消さない", () => {
    const button = renderTooltip();
    fireEvent.pointerEnter(button, { pointerType: "mouse" });
    wait(500);
    fireEvent.pointerLeave(button, { pointerType: "mouse" });
    wait(50);
    fireEvent.pointerEnter(tooltip(), { pointerType: "mouse" });
    wait(1000);
    expect(isOpen()).toBe(true);
    fireEvent.pointerLeave(tooltip(), { pointerType: "mouse" });
    wait(100);
    expect(isOpen()).toBe(false);
  });

  it("タッチでは出さない", () => {
    const button = renderTooltip();
    fireEvent.pointerEnter(button, { pointerType: "touch" });
    wait(1000);
    expect(isOpen()).toBe(false);
  });

  it("キーボードでフォーカスしたらすぐに出し、フォーカスが外れたら消す", () => {
    const button = renderTooltip();
    act(() => button.focus());
    expect(isOpen()).toBe(true);
    act(() => screen.getByRole("button", { name: "次の操作" }).focus());
    expect(isOpen()).toBe(false);
  });

  it("Esc キーで消す。フォーカスが対象になくても消せる", () => {
    const button = renderTooltip();
    fireEvent.pointerEnter(button, { pointerType: "mouse" });
    wait(500);
    expect(isOpen()).toBe(true);
    act(() => {
      fireEvent.keyDown(document.body, { key: "Escape" });
    });
    expect(isOpen()).toBe(false);
  });

  it("Esc キーはツールチップだけを消し、外側には伝えない", () => {
    const onKeyDown = vi.fn();
    render(
      <div onKeyDown={onKeyDown}>
        <Tooltip content="タイトルを変更する">
          <Button variant="ghost" size="icon" aria-label="タイトルを変更する"><PencilIcon aria-hidden="true" className="size-4" /></Button>
        </Tooltip>
      </div>,
    );
    const button = screen.getByRole("button", { name: "タイトルを変更する" });
    act(() => button.focus());
    act(() => {
      fireEvent.keyDown(button, { key: "Escape" });
    });
    expect(isOpen()).toBe(false);
    expect(onKeyDown).not.toHaveBeenCalled();
    // 消えた後の Esc キーは、外側に伝える
    act(() => {
      fireEvent.keyDown(button, { key: "Escape" });
    });
    expect(onKeyDown).toHaveBeenCalledOnce();
  });

  it("anchor positioning に対応していなければ、対象の真下・中央に置く", () => {
    vi.stubGlobal("CSS", { supports: () => false });
    const button = renderTooltip();
    button.getBoundingClientRect = () => ({ top: 10, bottom: 54, left: 100, right: 144, width: 44, height: 44, x: 100, y: 10, toJSON: () => ({}) });
    tooltip().getBoundingClientRect = () => ({ top: 0, bottom: 28, left: 0, right: 100, width: 100, height: 28, x: 0, y: 0, toJSON: () => ({}) });
    act(() => button.focus());
    expect(tooltip().style.top).toBe("58px");
    expect(tooltip().style.left).toBe("72px");
    // my-1 の余白を外し、隙間を GAP の4pxだけにする
    expect(tooltip().style.margin).toBe("0px");
  });

  it("anchor positioning に対応していなければ、下に入らないときは上に出し、左右は画面の中に収める", () => {
    vi.stubGlobal("CSS", { supports: () => false });
    const button = renderTooltip();
    // 画面の左下の隅に置いた対象（画面は jsdom の既定の 1024x768）
    button.getBoundingClientRect = () => ({ top: 740, bottom: 760, left: 0, right: 20, width: 20, height: 20, x: 0, y: 740, toJSON: () => ({}) });
    tooltip().getBoundingClientRect = () => ({ top: 0, bottom: 28, left: 0, right: 100, width: 100, height: 28, x: 0, y: 0, toJSON: () => ({}) });
    act(() => button.focus());
    expect(tooltip().style.top).toBe("708px");
    expect(tooltip().style.left).toBe("8px");
  });

  it("anchor positioning に対応していれば、位置を計算しない", () => {
    vi.stubGlobal("CSS", { supports: () => true });
    const button = renderTooltip();
    act(() => button.focus());
    expect(tooltip().style.top).toBe("");
    expect(tooltip().className).toContain("[position-area:block-end]");
  });

  it("角は rounded-sm、文字は text-sm で描き、z- を付けない", () => {
    renderTooltip();
    const className = tooltip().className;
    expect(className).toContain("rounded-sm");
    expect(className).toContain("text-sm");
    expect(className).not.toMatch(/(^|\s)z-/);
  });
});
