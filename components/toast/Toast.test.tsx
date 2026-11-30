import { act, fireEvent, render, screen } from "@testing-library/react";
import { ToastProvider, useToast, type ShowToast } from "./Toast.js";

// jsdom は Popover API を持たない（[popover] を隠す既定のスタイルだけを持つ）。
// 開閉と、開いている間の表示だけを、最小の形で補う
const openPopovers = new WeakSet<HTMLElement>();
const style = document.createElement("style");
style.textContent = "[data-popover-open] { display: block !important; }";
const calls: string[] = [];

function showPopover(this: HTMLElement) {
  openPopovers.add(this);
  this.setAttribute("data-popover-open", "");
  calls.push("show");
}

function hidePopover(this: HTMLElement) {
  openPopovers.delete(this);
  this.removeAttribute("data-popover-open");
  calls.push("hide");
}

const original = {
  showPopover: HTMLElement.prototype.showPopover,
  hidePopover: HTMLElement.prototype.hidePopover,
  matches: Element.prototype.matches,
};

beforeAll(() => {
  Object.assign(HTMLElement.prototype, { showPopover, hidePopover });
  // jsdom は :popover-open を知らず、showModal() を持たないので、補った状態で答える
  Element.prototype.matches = function (this: Element, selector: string) {
    if (selector === ":popover-open") return openPopovers.has(this as HTMLElement);
    if (selector === ":modal") return this.hasAttribute("data-modal");
    return original.matches.call(this, selector);
  } as typeof Element.prototype.matches;
  document.head.append(style);
});

afterAll(() => {
  Object.assign(HTMLElement.prototype, { showPopover: original.showPopover, hidePopover: original.hidePopover });
  Element.prototype.matches = original.matches;
  style.remove();
});

beforeEach(() => {
  vi.useFakeTimers();
  calls.length = 0;
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

// 出す関数を外から呼べるように取り出す
function renderToast() {
  let toast!: ShowToast;
  function Capture() {
    toast = useToast();
    return <button type="button">外の操作</button>;
  }
  render(
    <ToastProvider>
      <Capture />
    </ToastProvider>,
  );
  return (message: string, options?: Parameters<ShowToast>[1]) => act(() => toast(message, options));
}

function region() {
  return screen.getByRole("status");
}

function messages() {
  return Array.from(region().querySelectorAll("p")).map(p => p.textContent);
}

function wait(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

describe("ToastProvider", () => {
  it("読み上げの領域を、トーストを出す前から最前面の層（popover=manual）に出しておく", () => {
    renderToast();
    expect(region().getAttribute("popover")).toBe("manual");
    expect(openPopovers.has(region())).toBe(true);
    expect(messages()).toEqual([]);
  });

  it("出したトーストを role=status の中に出し、閉じるボタンを付ける", () => {
    const toast = renderToast();
    toast("保存しました。");
    expect(region().textContent).toContain("保存しました。");
    expect(screen.getByRole("button", { name: "閉じる" })).toBeTruthy();
  });

  it("5秒で消える", () => {
    const toast = renderToast();
    toast("保存しました。");
    wait(4999);
    expect(messages()).toEqual(["保存しました。"]);
    wait(1);
    expect(messages()).toEqual([]);
  });

  it("閉じるボタンで消える", () => {
    const toast = renderToast();
    toast("保存しました。");
    act(() => fireEvent.click(screen.getByRole("button", { name: "閉じる" })));
    expect(messages()).toEqual([]);
  });

  it("新しい順に並べ、上限の3件を超えたら古いものから消す", () => {
    const toast = renderToast();
    toast("1件目");
    toast("2件目");
    toast("3件目");
    toast("4件目");
    expect(messages()).toEqual(["4件目", "3件目", "2件目"]);
  });

  it("操作を含むトーストは10秒で消え、操作を押すと実行してから消える", () => {
    const onClick = vi.fn();
    const toast = renderToast();
    toast("ゴミ箱に移動しました。", { action: { label: "元に戻す", onClick } });
    wait(9999);
    expect(messages()).toEqual(["ゴミ箱に移動しました。"]);
    act(() => fireEvent.click(screen.getByRole("button", { name: "元に戻す" })));
    expect(onClick).toHaveBeenCalledOnce();
    expect(messages()).toEqual([]);
  });

  it("マウスが乗っている間は時間を止め、離れたら残りの時間で消す", () => {
    const toast = renderToast();
    toast("保存しました。");
    wait(3000);
    act(() => fireEvent.pointerEnter(region().querySelector("p")!));
    wait(10000);
    expect(messages()).toEqual(["保存しました。"]);
    act(() => fireEvent.pointerLeave(region().querySelector("p")!));
    wait(1999);
    expect(messages()).toEqual(["保存しました。"]);
    wait(1);
    expect(messages()).toEqual([]);
  });

  it("フォーカスがある間は時間を止め、外れたら再開する", () => {
    const toast = renderToast();
    toast("保存しました。");
    act(() => screen.getByRole("button", { name: "閉じる" }).focus());
    wait(10000);
    expect(messages()).toEqual(["保存しました。"]);
    act(() => screen.getByRole("button", { name: "外の操作" }).focus());
    wait(5000);
    expect(messages()).toEqual([]);
  });

  it("フォーカスのあったトーストを閉じたら、ほかのトーストの時間を再開する", () => {
    const toast = renderToast();
    toast("1件目");
    toast("2件目");
    const close = screen.getAllByRole("button", { name: "閉じる" })[0];
    act(() => close.focus());
    act(() => fireEvent.click(close));
    expect(messages()).toEqual(["1件目"]);
    wait(5000);
    expect(messages()).toEqual([]);
  });

  it("ダイアログを開いたら、トーストを手前に出し直す", async () => {
    renderToast();
    calls.length = 0;
    const dialog = document.createElement("dialog");
    document.body.append(dialog);
    dialog.setAttribute("open", "");
    // MutationObserver の知らせは、マイクロタスクで届く
    await act(async () => {
      await Promise.resolve();
    });
    expect(calls).toEqual(["hide", "show"]);
    dialog.remove();
  });

  it("モーダルのダイアログを開いている間に、操作のあるトーストを出すと、1回だけ知らせる", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const toast = renderToast();
    const dialog = document.createElement("dialog");
    // jsdom は showModal() を持たないので、モーダルで開いた状態を data-modal で表す
    dialog.setAttribute("data-modal", "");
    dialog.setAttribute("open", "");
    document.body.append(dialog);
    toast("保存しました。");
    expect(warn).not.toHaveBeenCalled();
    toast("ゴミ箱に移動しました。", { action: { label: "元に戻す", onClick: () => {} } });
    toast("ゴミ箱に移動しました。", { action: { label: "元に戻す", onClick: () => {} } });
    expect(warn).toHaveBeenCalledOnce();
    dialog.remove();
  });

  it("ToastProvider の外で useToast を使うと、エラーにする", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    function Outside() {
      useToast();
      return null;
    }
    expect(() => render(<Outside />)).toThrow("ToastProvider");
  });
});
