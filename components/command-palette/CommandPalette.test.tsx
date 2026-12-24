import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { useState } from "react";
import { Button } from "../button/Button.js";
import { installDialogPolyfill } from "../../test/dialog.js";
import { CommandPalette, useCommandPaletteShortcut, type CommandPaletteItem } from "./CommandPalette.js";

beforeAll(installDialogPolyfill);

function Example({ onSelect = () => {} }: { onSelect?: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const items: CommandPaletteItem[] = [
    { id: "create", group: "操作", label: "ドキュメントを作成する", keywords: ["new"], shortcut: "Ctrl+Alt+N", onSelect: () => onSelect("create") },
    { id: "documents", group: "画面", label: "ドキュメントを開く", onSelect: () => onSelect("documents") },
    { id: "trash", group: "画面", label: "ゴミ箱を開く", onSelect: () => onSelect("trash") },
    { id: "upload", group: "操作", label: "ファイルをアップロードする", onSelect: () => onSelect("upload") },
  ];
  return (
    <>
      <Button onClick={() => setOpen(true)}>操作や画面を検索</Button>
      <CommandPalette open={open} onClose={() => setOpen(false)} items={items} />
    </>
  );
}

const input = () => screen.getByRole<HTMLInputElement>("combobox", { name: "操作や画面を検索" });
const optionNames = () => screen.queryAllByRole("option").map(option => option.textContent);
const activeOption = () => {
  const id = input().getAttribute("aria-activedescendant");
  return id ? document.getElementById(id)?.textContent : undefined;
};

function open() {
  const trigger = screen.getByRole("button", { name: "操作や画面を検索" });
  trigger.focus();
  fireEvent.click(trigger);
  // ブラウザの showModal() は中の最初の入力欄へフォーカスを移す。代わりのものは移さないので、ここで移す
  act(() => input().focus());
  return trigger;
}

function type(text: string) {
  act(() => {
    fireEvent.change(input(), { target: { value: text } });
  });
}

function key(name: string, init: KeyboardEventInit = {}) {
  act(() => {
    fireEvent.keyDown(input(), { key: name, ...init });
  });
}

describe("CommandPalette", () => {
  it("名前を持つ dialog の中に、listbox を結んだ combobox を置く", () => {
    render(<Example />);
    expect(screen.queryByRole("dialog")).toBeNull();
    open();
    const dialog = screen.getByRole("dialog", { name: "操作や画面を検索" });
    expect(dialog.tagName).toBe("DIALOG");
    expect(input().getAttribute("aria-expanded")).toBe("true");
    expect(input().getAttribute("aria-autocomplete")).toBe("list");
    const listbox = document.getElementById(input().getAttribute("aria-controls")!);
    expect(listbox?.getAttribute("role")).toBe("listbox");
  });

  it("見出しごとに、初めに出てきた順でまとめ、先頭の項目を指す", () => {
    render(<Example />);
    open();
    const groups = screen.getAllByRole("group");
    expect(groups.map(group => group.getAttribute("aria-labelledby") && document.getElementById(group.getAttribute("aria-labelledby")!)?.textContent)).toEqual(["操作", "画面"]);
    expect(optionNames()).toEqual(["ドキュメントを作成するCtrl+Alt+N", "ファイルをアップロードする", "ドキュメントを開く", "ゴミ箱を開く"]);
    expect(activeOption()).toBe("ドキュメントを作成するCtrl+Alt+N");
    expect(screen.getByText("Ctrl+Alt+N").tagName).toBe("KBD");
  });

  it("名前と絞り込みの語の部分一致で絞り、先頭を指し直す", () => {
    render(<Example />);
    open();
    type("開く");
    expect(optionNames()).toEqual(["ドキュメントを開く", "ゴミ箱を開く"]);
    expect(activeOption()).toBe("ドキュメントを開く");
    type("ＮＥＷ");
    expect(optionNames()).toEqual(["ドキュメントを作成するCtrl+Alt+N"]);
  });

  it("矢印キーで見出しをまたいで移り、端では反対の端へ回る", () => {
    render(<Example />);
    open();
    key("ArrowDown");
    expect(activeOption()).toBe("ファイルをアップロードする");
    key("ArrowDown");
    expect(activeOption()).toBe("ドキュメントを開く");
    key("ArrowUp");
    key("ArrowUp");
    key("ArrowUp");
    expect(activeOption()).toBe("ゴミ箱を開く");
  });

  it("Enterキーで、閉じてから指している項目を実行し、開いた要素へフォーカスを戻す", () => {
    const onSelect = vi.fn();
    render(<Example onSelect={onSelect} />);
    const trigger = open();
    type("ゴミ箱");
    key("Enter");
    expect(onSelect).toHaveBeenCalledWith("trash");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("項目を押すと実行する", () => {
    const onSelect = vi.fn();
    render(<Example onSelect={onSelect} />);
    open();
    fireEvent.click(screen.getByRole("option", { name: "ドキュメントを開く" }));
    expect(onSelect).toHaveBeenCalledWith("documents");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("0件のときは、文を出して読み上げにも伝え、Enterキーでは何もしない", () => {
    const onSelect = vi.fn();
    render(<Example onSelect={onSelect} />);
    open();
    type("印刷");
    expect(optionNames()).toEqual([]);
    expect(input().hasAttribute("aria-activedescendant")).toBe(false);
    expect(screen.getByRole("status").textContent).toBe("一致する操作や画面がありません。");
    key("Enter");
    expect(onSelect).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("変換中の Enter キーでは実行しない", () => {
    const onSelect = vi.fn();
    render(<Example onSelect={onSelect} />);
    open();
    key("Enter", { isComposing: true });
    // Safari は、確定した Enter の keydown を compositionend の後に、keyCode 229 で送る
    key("Enter", { keyCode: 229 });
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("Escキーで閉じ、開き直すと入力した語を消す", () => {
    render(<Example />);
    const trigger = open();
    type("ゴミ箱");
    fireEvent.keyDown(input(), { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);
    open();
    expect(input().value).toBe("");
    expect(optionNames()).toHaveLength(4);
  });
});

describe("useCommandPaletteShortcut", () => {
  const platform = Object.getOwnPropertyDescriptor(Navigator.prototype, "platform");
  afterEach(() => {
    if (platform) Object.defineProperty(Navigator.prototype, "platform", platform);
  });

  function setPlatform(value: string) {
    Object.defineProperty(Navigator.prototype, "platform", { configurable: true, get: () => value });
  }

  it("macOS 以外では Ctrl+K で呼び、表示は Ctrl+K にする", () => {
    setPlatform("Win32");
    const onOpen = vi.fn();
    const { result } = renderHook(() => useCommandPaletteShortcut(onOpen));
    expect(result.current).toEqual({ label: "Ctrl+K", ariaKeyShortcuts: "Control+K" });
    fireEvent.keyDown(document, { key: "k", metaKey: true });
    expect(onOpen).not.toHaveBeenCalled();
    const event = new KeyboardEvent("keydown", { key: "k", ctrlKey: true, cancelable: true });
    document.dispatchEvent(event);
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(event.defaultPrevented).toBe(true);
  });

  it("macOS では ⌘K で呼び、Ctrl+K は奪わない", () => {
    setPlatform("MacIntel");
    const onOpen = vi.fn();
    const { result } = renderHook(() => useCommandPaletteShortcut(onOpen));
    expect(result.current).toEqual({ label: "⌘K", ariaKeyShortcuts: "Meta+K" });
    fireEvent.keyDown(document, { key: "k", ctrlKey: true });
    expect(onOpen).not.toHaveBeenCalled();
    fireEvent.keyDown(document, { key: "K", metaKey: true });
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it("Shift や Alt を伴うときと、変換中は呼ばない。外したら呼ばない", () => {
    setPlatform("Win32");
    const onOpen = vi.fn();
    const { unmount } = renderHook(() => useCommandPaletteShortcut(onOpen));
    fireEvent.keyDown(document, { key: "k", ctrlKey: true, shiftKey: true });
    fireEvent.keyDown(document, { key: "k", ctrlKey: true, altKey: true });
    fireEvent.keyDown(document, { key: "k", ctrlKey: true, isComposing: true });
    expect(onOpen).not.toHaveBeenCalled();
    unmount();
    fireEvent.keyDown(document, { key: "k", ctrlKey: true });
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("項目が0個のときも、0件の文を出し、Enterキーでは何もしない", () => {
    render(<CommandPalette open onClose={() => {}} items={[]} />);
    expect(screen.queryAllByRole("option")).toHaveLength(0);
    expect(screen.getByRole("status").textContent).toBe("一致する操作や画面がありません。");
    fireEvent.keyDown(screen.getByRole("combobox"), { key: "Enter" });
    expect(screen.getByRole("dialog")).toBeTruthy();
  });
});
