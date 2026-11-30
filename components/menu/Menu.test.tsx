import { act, fireEvent, render, screen } from "@testing-library/react";
import { EllipsisIcon } from "lucide-react";
import { Menu, MenuItem, MenuSeparator } from "./Menu.js";

// jsdom は Popover API を持たない（[popover] を隠す既定のスタイルだけを持つ）。
// 開閉、toggle イベント、popovertarget の押下、開いている間の表示だけを、最小の形で補う
const openPopovers = new WeakSet<HTMLElement>();
const style = document.createElement("style");
style.textContent = "[data-popover-open] { display: block !important; }";

function dispatchToggle(el: HTMLElement, type: "beforetoggle" | "toggle", newState: "open" | "closed") {
  el.dispatchEvent(Object.assign(new Event(type), { newState, oldState: newState === "open" ? "closed" : "open" }));
}

function showPopover(this: HTMLElement) {
  if (openPopovers.has(this)) return;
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

function togglePopover(this: HTMLElement) {
  if (openPopovers.has(this)) hidePopover.call(this);
  else showPopover.call(this);
  return openPopovers.has(this);
}

function invokePopoverTarget(e: Event) {
  const invoker = (e.target as Element).closest("[popovertarget]");
  if (!invoker) return;
  const target = document.getElementById(invoker.getAttribute("popovertarget") ?? "");
  if (target) togglePopover.call(target);
}

const original = {
  showPopover: HTMLElement.prototype.showPopover,
  hidePopover: HTMLElement.prototype.hidePopover,
  togglePopover: HTMLElement.prototype.togglePopover,
};

beforeAll(() => {
  Object.assign(HTMLElement.prototype, { showPopover, hidePopover, togglePopover });
  document.addEventListener("click", invokePopoverTarget);
  document.head.append(style);
});

afterAll(() => {
  Object.assign(HTMLElement.prototype, original);
  document.removeEventListener("click", invokePopoverTarget);
  style.remove();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function renderMenu(onDelete = vi.fn()) {
  render(
    <>
      <Menu label="ドキュメントの操作">
        <MenuItem>名前を変更する</MenuItem>
        <MenuItem>複製する</MenuItem>
        <MenuItem disabled>移動する</MenuItem>
        <MenuSeparator />
        <MenuItem variant="danger" onClick={onDelete}>削除する</MenuItem>
      </Menu>
      <button type="button">次の操作</button>
    </>,
  );
  return screen.getByRole("button", { name: "ドキュメントの操作" });
}

function open(button: HTMLElement) {
  act(() => {
    button.focus();
    fireEvent.click(button);
  });
}

function isOpen() {
  return openPopovers.has(document.querySelector<HTMLElement>('[role="menu"]')!);
}

function key(name: string) {
  fireEvent.keyDown(document.activeElement!, { key: name });
}

describe("Menu", () => {
  it("開くボタンに aria-haspopup と aria-expanded を付け、メニューと結ぶ", () => {
    const button = renderMenu();
    const menu = document.querySelector('[role="menu"]')!;
    expect(button.getAttribute("aria-haspopup")).toBe("menu");
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(button.getAttribute("popovertarget")).toBe(menu.id);
    expect(button.getAttribute("aria-controls")).toBe(menu.id);
    expect(menu.getAttribute("popover")).toBe("auto");
    expect(menu.getAttribute("aria-labelledby")).toBe(button.id);
  });

  it("開いたら aria-expanded を true にし、最初の項目にフォーカスを移す", () => {
    const button = renderMenu();
    open(button);
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "名前を変更する" }));
  });

  it("閉じている間は項目を隠し、開いた項目は Tab キーで止まらない", () => {
    const button = renderMenu();
    expect(screen.queryByRole("menuitem")).toBeNull();
    open(button);
    for (const item of screen.getAllByRole("menuitem")) {
      expect(item.tabIndex).toBe(-1);
    }
  });

  it("上下の矢印キーで項目を移り、端では反対の端へ回る。押せない項目は飛ばす", () => {
    open(renderMenu());
    key("ArrowDown");
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "複製する" }));
    key("ArrowDown");
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "削除する" }));
    key("ArrowDown");
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "名前を変更する" }));
    key("ArrowUp");
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "削除する" }));
  });

  it("Home と End で最初と最後の項目へ移る", () => {
    open(renderMenu());
    key("End");
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "削除する" }));
    key("Home");
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "名前を変更する" }));
  });

  it("頭文字のキーでは項目を移らない", () => {
    open(renderMenu());
    key("複");
    key("d");
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "名前を変更する" }));
  });

  it("Esc キーで閉じて、開いたボタンへフォーカスを戻す", () => {
    const button = renderMenu();
    open(button);
    act(() => key("Escape"));
    expect(isOpen()).toBe(false);
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(button);
  });

  it("項目を選んだら、閉じて開いたボタンへフォーカスを戻してから、項目の操作を実行する", () => {
    let focusedOnSelect: Element | null = null;
    const onDelete = vi.fn(() => {
      focusedOnSelect = document.activeElement;
    });
    const button = renderMenu(onDelete);
    open(button);
    act(() => fireEvent.click(screen.getByRole("menuitem", { name: "削除する" })));
    expect(onDelete).toHaveBeenCalledOnce();
    expect(focusedOnSelect).toBe(button);
    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(button);
  });

  it("Tab キーでメニューの外へ出たら閉じ、フォーカスは移った先に残す", () => {
    const button = renderMenu();
    open(button);
    const next = screen.getByRole("button", { name: "次の操作" });
    act(() => {
      key("Tab");
      next.focus();
    });
    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(next);
  });

  it("Tab キーを押さずにフォーカスが外れたときは閉じない", () => {
    open(renderMenu());
    act(() => screen.getByRole("button", { name: "次の操作" }).focus());
    expect(isOpen()).toBe(true);
  });

  it("anchor positioning に対応していなければ、開いたボタンの真下に置く", () => {
    vi.stubGlobal("CSS", { supports: () => false });
    const button = renderMenu();
    button.getBoundingClientRect = () => ({ top: 10, bottom: 54, left: 20, right: 140, width: 120, height: 44, x: 20, y: 10, toJSON: () => ({}) });
    open(button);
    const menu = document.querySelector<HTMLElement>('[role="menu"]')!;
    expect(menu.style.top).toBe("54px");
    expect(menu.style.left).toBe("20px");
  });

  it("anchor positioning に対応していれば、位置を計算しない", () => {
    vi.stubGlobal("CSS", { supports: () => true });
    open(renderMenu());
    const menu = document.querySelector<HTMLElement>('[role="menu"]')!;
    expect(menu.style.top).toBe("");
    expect(menu.className).toContain("[position-area:block-end_span-inline-end]");
  });

  it("icon を渡すと、label を名前にしたアイコンだけのボタンで開く", () => {
    render(
      <Menu label="その他の操作" icon={<EllipsisIcon aria-hidden="true" className="size-4" />}>
        <MenuItem>複製する</MenuItem>
        <MenuItem>移動する</MenuItem>
      </Menu>,
    );
    const button = screen.getByRole("button", { name: "その他の操作" });
    expect(button.className).toContain("size-11");
    expect(button.textContent).toBe("");
  });

  it("開くボタンの文字を text-trim で包む", () => {
    renderMenu();
    expect(screen.getByText("ドキュメントの操作").className).toBe("text-trim");
  });

  it("操作が1つ以下のメニューは、開いたときに1回だけ知らせる", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <Menu label="ドキュメントの操作">
        <MenuItem>ドキュメントを共有する</MenuItem>
      </Menu>,
    );
    const button = screen.getByRole("button", { name: "ドキュメントの操作" });
    open(button);
    act(() => key("Escape"));
    open(button);
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });
});

describe("MenuItem", () => {
  it("danger は danger-text の文字で描き、区切り線を separator として伝える", () => {
    open(renderMenu());
    expect(screen.getByRole("menuitem", { name: "削除する" }).className).toContain("text-danger-text");
    expect(screen.getByRole("separator")).toBeTruthy();
  });
});
