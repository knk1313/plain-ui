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
function renderToast({ withMain = false } = {}) {
  let toast!: ShowToast;
  function Capture() {
    toast = useToast();
    return <button type="button">外の操作</button>;
  }
  render(
    <ToastProvider>
      {withMain ? (
        <main>
          <Capture />
        </main>
      ) : (
        <Capture />
      )}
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

  // ブラウザは、マウスを乗せた要素がページから消えたとき、その要素の pointerout を出さない。
  // ここでも、閉じた後に pointerleave を起こさずに、同じ状態を作る
  describe("マウスを乗せたトーストを閉じたとき", () => {
    function closeByMouse(message: string) {
      const item = screen.getByText(message).parentElement!;
      act(() => fireEvent.pointerEnter(item.querySelector("p")!));
      act(() => fireEvent.click(item.querySelector("[data-toast-close]")!));
    }

    it("後から出したトーストを、マウスを乗せていなければ5秒で消す", () => {
      const toast = renderToast();
      toast("1件目");
      closeByMouse("1件目");
      toast("2件目");
      wait(4999);
      expect(messages()).toEqual(["2件目"]);
      wait(1);
      expect(messages()).toEqual([]);
    });

    it("残っているトーストの時間を再開する", () => {
      const toast = renderToast();
      toast("1件目");
      toast("2件目");
      closeByMouse("2件目");
      wait(5000);
      expect(messages()).toEqual([]);
    });

    it("マウスの下に次のトーストが来たら時間を止め続け、離れたら再開する", () => {
      const toast = renderToast();
      toast("1件目");
      toast("2件目");
      closeByMouse("2件目");
      const next = screen.getByText("1件目");
      // Chrome は、消えた要素の親から次の要素へ移ったものとして pointerover を出す
      act(() => fireEvent.pointerOver(next, { relatedTarget: next.parentElement!.parentElement }));
      wait(10000);
      expect(messages()).toEqual(["1件目"]);
      act(() => fireEvent.pointerLeave(next));
      wait(5000);
      expect(messages()).toEqual([]);
    });

    it("マウスを乗せていないトーストが上限を超えて消えても、時間を止め続ける", () => {
      const toast = renderToast();
      toast("1件目");
      toast("2件目");
      toast("3件目");
      act(() => fireEvent.pointerEnter(screen.getByText("3件目")));
      toast("4件目");
      wait(10000);
      expect(messages()).toEqual(["4件目", "3件目", "2件目"]);
    });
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

  it("フォーカスのあったトーストを閉じても、次のトーストへ移ったフォーカスで時間を止め続け、外れたら再開する", () => {
    const toast = renderToast();
    toast("1件目");
    toast("2件目");
    const close = screen.getAllByRole("button", { name: "閉じる" })[0];
    act(() => close.focus());
    act(() => fireEvent.click(close));
    expect(messages()).toEqual(["1件目"]);
    wait(10000);
    expect(messages()).toEqual(["1件目"]);
    act(() => screen.getByRole("button", { name: "外の操作" }).focus());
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

  describe("フォーカスが乗っているトーストを閉じたとき", () => {
    // トーストに移る前のフォーカスを、外の操作のボタンに置く
    function focusOutside() {
      const outside = screen.getByRole("button", { name: "外の操作" });
      act(() => outside.focus());
      return outside;
    }

    it("閉じるボタンで閉じたら、次のトースト（1つ下）の閉じるボタンへ移す", () => {
      const toast = renderToast();
      focusOutside();
      toast("1件目");
      toast("2件目");
      toast("3件目");
      const [newest, middle, oldest] = screen.getAllByRole("button", { name: "閉じる" });
      act(() => middle.focus());
      act(() => fireEvent.click(middle));
      expect(messages()).toEqual(["3件目", "1件目"]);
      expect(document.activeElement).toBe(oldest);
      expect(newest).not.toBe(document.activeElement);
    });

    it("一番下のトーストを閉じたら、1つ上のトーストの閉じるボタンへ移す", () => {
      const toast = renderToast();
      toast("1件目");
      toast("2件目");
      const [newest, oldest] = screen.getAllByRole("button", { name: "閉じる" });
      act(() => oldest.focus());
      act(() => fireEvent.click(oldest));
      expect(messages()).toEqual(["2件目"]);
      expect(document.activeElement).toBe(newest);
    });

    it("ほかにトーストがなければ、トーストに移る前の要素へ戻す", () => {
      const toast = renderToast();
      const outside = focusOutside();
      toast("保存しました。");
      act(() => screen.getByRole("button", { name: "閉じる" }).focus());
      act(() => fireEvent.click(screen.getByRole("button", { name: "閉じる" })));
      expect(messages()).toEqual([]);
      expect(document.activeElement).toBe(outside);
    });

    it("操作のボタンで閉じても、トーストに移る前の要素へ戻す", () => {
      const toast = renderToast();
      const outside = focusOutside();
      toast("ゴミ箱に移動しました。", { action: { label: "元に戻す", onClick: () => {} } });
      const action = screen.getByRole("button", { name: "元に戻す" });
      act(() => action.focus());
      act(() => fireEvent.click(action));
      expect(messages()).toEqual([]);
      expect(document.activeElement).toBe(outside);
    });

    it("操作の onClick がフォーカスをほかへ移したときは、移した先を残す", () => {
      const toast = renderToast();
      focusOutside();
      const target = document.createElement("input");
      document.body.append(target);
      toast("ゴミ箱に移動しました。", { action: { label: "元に戻す", onClick: () => target.focus() } });
      const action = screen.getByRole("button", { name: "元に戻す" });
      act(() => action.focus());
      act(() => fireEvent.click(action));
      expect(document.activeElement).toBe(target);
      target.remove();
    });

    it("時間切れで閉じても、トーストに移る前の要素へ戻す", () => {
      const toast = renderToast();
      const outside = focusOutside();
      toast("保存しました。");
      const close = screen.getByRole("button", { name: "閉じる" });
      act(() => close.focus());
      // ウィンドウを離れると、フォーカスは閉じるボタンに残ったまま blur が届き、時間が進む
      act(() => fireEvent.focusOut(close, { relatedTarget: null }));
      wait(5000);
      expect(messages()).toEqual([]);
      expect(document.activeElement).toBe(outside);
    });

    it("戻す先の要素がもうなければ、body に落とさず、使う側の main へ移す", () => {
      const toast = renderToast({ withMain: true });
      const removed = document.createElement("button");
      document.body.append(removed);
      act(() => removed.focus());
      toast("保存しました。");
      act(() => screen.getByRole("button", { name: "閉じる" }).focus());
      removed.remove();
      act(() => fireEvent.click(screen.getByRole("button", { name: "閉じる" })));
      const main = screen.getByRole("main");
      expect(document.activeElement).toBe(main);
      // Tabキーの順に入らないように tabindex="-1" を付け、フォーカスが外れたら取り除く
      expect(main.getAttribute("tabindex")).toBe("-1");
      act(() => screen.getByRole("button", { name: "外の操作" }).focus());
      expect(main.hasAttribute("tabindex")).toBe(false);
    });

    it("戻す先の要素がもうなく、main もなければ、トーストを出したときにフォーカスがあった要素へ戻す", () => {
      const toast = renderToast();
      const opener = focusOutside();
      toast("保存しました。");
      // トーストに移る前に、別の要素へフォーカスを移しておき、その要素を消す
      const removed = document.createElement("button");
      document.body.append(removed);
      act(() => removed.focus());
      act(() => screen.getByRole("button", { name: "閉じる" }).focus());
      removed.remove();
      act(() => fireEvent.click(screen.getByRole("button", { name: "閉じる" })));
      expect(messages()).toEqual([]);
      expect(document.activeElement).toBe(opener);
    });

    it("main がなく、トーストを出したときの要素もなければ、body に残す", () => {
      const toast = renderToast();
      const removed = document.createElement("button");
      document.body.append(removed);
      act(() => removed.focus());
      toast("保存しました。");
      act(() => screen.getByRole("button", { name: "閉じる" }).focus());
      removed.remove();
      act(() => fireEvent.click(screen.getByRole("button", { name: "閉じる" })));
      expect(messages()).toEqual([]);
      expect(document.activeElement).toBe(document.body);
    });

    it("フォーカスが乗っていないトーストが消えても、フォーカスを動かさない", () => {
      const toast = renderToast();
      const outside = focusOutside();
      toast("保存しました。");
      wait(5000);
      expect(messages()).toEqual([]);
      expect(document.activeElement).toBe(outside);
    });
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
