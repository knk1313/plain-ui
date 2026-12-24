import { act, fireEvent, render, screen } from "@testing-library/react";
import { useRef, useState } from "react";
import { installPopoverPolyfill, isPopoverOpen } from "../../test/popover.js";
import { ComposerPanel, type ComposerPanelOption } from "./ComposerPanel.js";

installPopoverPolyfill();

const commands: ComposerPanelOption[] = [
  { value: "summarize", label: "/summarize", description: "要約する" },
  { value: "translate", label: "/translate" },
  { value: "table", label: "/table" },
];

interface DemoProps {
  onSend?: () => void;
  onSelect?: (option: ComposerPanelOption) => void;
  onClose?: () => void;
  initialOpen?: boolean;
  options?: ComposerPanelOption[];
}

// 入力欄は使う側が持つ。開閉も使う側で決める
function Demo({ onSend, onSelect, onClose, initialOpen = true, options = commands }: DemoProps) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [open, setOpen] = useState(initialOpen);
  return (
    <>
      <textarea
        ref={ref}
        aria-label="メッセージ"
        onKeyDown={e => {
          if (e.key === "Enter" && !e.shiftKey) onSend?.();
        }}
      />
      <button type="button" onClick={() => setOpen(true)}>開く</button>
      <ComposerPanel
        anchor={ref}
        open={open}
        label="コマンド"
        options={options}
        onSelect={option => {
          onSelect?.(option);
          setOpen(false);
        }}
        onClose={() => {
          onClose?.();
          setOpen(false);
        }}
      />
    </>
  );
}

const input = () => screen.getByRole<HTMLTextAreaElement>("textbox", { name: "メッセージ" });
const panel = () => document.querySelector<HTMLElement>("[popover]");
const activeOption = () => {
  const id = input().getAttribute("aria-activedescendant");
  return id ? document.getElementById(id)?.textContent : undefined;
};

function key(name: string, init: KeyboardEventInit = {}) {
  act(() => {
    fireEvent.keyDown(input(), { key: name, ...init });
  });
}

const originalTextareaRect = HTMLTextAreaElement.prototype.getBoundingClientRect;
const originalDivRect = HTMLDivElement.prototype.getBoundingClientRect;

afterEach(() => {
  vi.unstubAllGlobals();
  HTMLTextAreaElement.prototype.getBoundingClientRect = originalTextareaRect;
  HTMLDivElement.prototype.getBoundingClientRect = originalDivRect;
});

describe("ComposerPanel", () => {
  it("入力欄を textarea のまま、一覧を結ぶ aria-* を付ける", () => {
    render(<Demo />);
    expect(input().getAttribute("role")).toBeNull();
    expect(input().getAttribute("aria-autocomplete")).toBe("list");
    const listbox = document.getElementById(input().getAttribute("aria-controls")!);
    expect(listbox?.getAttribute("role")).toBe("listbox");
    expect(listbox?.getAttribute("aria-label")).toBe("コマンド");
  });

  it("open のときに出し、先頭の候補を指す", () => {
    render(<Demo />);
    expect(isPopoverOpen(panel())).toBe(true);
    expect(activeOption()).toBe("/summarize要約する");
  });

  it("閉じている間は出さず、aria-activedescendant を付けない", () => {
    render(<Demo initialOpen={false} />);
    expect(isPopoverOpen(panel())).toBe(false);
    expect(input().hasAttribute("aria-activedescendant")).toBe(false);
  });

  it("矢印キーで候補を移り、端では反対の端へ回る", () => {
    render(<Demo />);
    key("ArrowUp");
    expect(activeOption()).toBe("/table");
    key("ArrowDown");
    expect(activeOption()).toBe("/summarize要約する");
    key("ArrowDown");
    expect(activeOption()).toBe("/translate");
  });

  it("Enter キーで指している候補を選び、使う側の送信の処理には伝えない", () => {
    const onSend = vi.fn();
    const onSelect = vi.fn();
    render(<Demo onSend={onSend} onSelect={onSelect} />);
    key("ArrowDown");
    key("Enter");
    expect(onSelect).toHaveBeenCalledWith(commands[1]);
    expect(onSend).not.toHaveBeenCalled();
    expect(isPopoverOpen(panel())).toBe(false);
    // 閉じた後の Enter キーは、ふつうに送信に届く
    key("Enter");
    expect(onSend).toHaveBeenCalledTimes(1);
  });

  it("変換中の Enter キーでは選ばない", () => {
    const onSelect = vi.fn();
    render(<Demo onSelect={onSelect} />);
    act(() => {
      fireEvent.compositionStart(input());
    });
    key("Enter");
    expect(onSelect).not.toHaveBeenCalled();
    act(() => {
      fireEvent.compositionEnd(input());
    });
    // Safari は、確定した Enter の keydown を compositionend の後に、keyCode 229 で送る
    key("Enter", { keyCode: 229 });
    expect(onSelect).not.toHaveBeenCalled();
    key("Enter");
    expect(onSelect).toHaveBeenCalledWith(commands[0]);
  });

  it("Shift+Enter キーでは選ばない（改行に使う）", () => {
    const onSelect = vi.fn();
    render(<Demo onSelect={onSelect} />);
    key("Enter", { shiftKey: true });
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("候補が0件なら、Enter キーは送信に任せ、0件の文を読み上げで伝える", () => {
    const onSend = vi.fn();
    render(<Demo onSend={onSend} options={[]} />);
    expect(screen.getByRole("status").textContent).toBe("一致する候補がありません。");
    expect(input().hasAttribute("aria-activedescendant")).toBe(false);
    key("Enter");
    expect(onSend).toHaveBeenCalledTimes(1);
  });

  it("Esc キーで onClose を呼び、外へ伝えない", () => {
    const onClose = vi.fn();
    const outer = vi.fn();
    render(
      <div onKeyDown={outer}>
        <Demo onClose={onClose} />
      </div>,
    );
    key("Escape");
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(outer).not.toHaveBeenCalled();
    expect(isPopoverOpen(panel())).toBe(false);
  });

  it("入力欄から離れたら onClose を呼ぶ", () => {
    const onClose = vi.fn();
    render(<Demo onClose={onClose} />);
    act(() => {
      input().focus();
      input().blur();
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("候補を押すと選ぶ。押下ではフォーカスを入力欄から動かさない", () => {
    const onSelect = vi.fn();
    render(<Demo onSelect={onSelect} />);
    const option = screen.getByRole("option", { name: "/translate" });
    const mouseDown = fireEvent.mouseDown(option);
    expect(mouseDown).toBe(false);
    act(() => {
      fireEvent.click(option);
    });
    expect(onSelect).toHaveBeenCalledWith(commands[1]);
  });

  it("候補が変わったら、先頭の候補を指し直す", () => {
    function Narrowing() {
      const ref = useRef<HTMLTextAreaElement>(null);
      const [options, setOptions] = useState(commands);
      return (
        <>
          <textarea ref={ref} aria-label="メッセージ" />
          <button type="button" onClick={() => setOptions(commands.slice(1))}>絞る</button>
          <ComposerPanel anchor={ref} open label="コマンド" options={options} onSelect={() => {}} onClose={() => {}} />
        </>
      );
    }
    render(<Narrowing />);
    key("ArrowDown");
    key("ArrowDown");
    expect(activeOption()).toBe("/table");
    act(() => {
      fireEvent.click(screen.getByRole("button", { name: "絞る" }));
    });
    expect(activeOption()).toBe("/translate");
  });

  it("anchor positioning に対応していなければ、入力欄の真上に、同じ幅で置く", () => {
    vi.stubGlobal("CSS", { supports: () => false });
    const rect = (top: number, height: number, left: number, width: number) => () =>
      ({ top, bottom: top + height, left, right: left + width, width, height, x: left, y: top, toJSON: () => ({}) });
    HTMLTextAreaElement.prototype.getBoundingClientRect = rect(500, 96, 20, 600);
    HTMLDivElement.prototype.getBoundingClientRect = rect(0, 200, 0, 600);
    render(<Demo />);
    expect(panel()!.style.top).toBe("296px");
    expect(panel()!.style.left).toBe("20px");
    expect(panel()!.style.width).toBe("600px");
  });

  it("anchor positioning に対応していなければ、上に入らないときは入力欄の真下に置く", () => {
    vi.stubGlobal("CSS", { supports: () => false });
    const rect = (top: number, height: number) => () =>
      ({ top, bottom: top + height, left: 20, right: 620, width: 600, height, x: 20, y: top, toJSON: () => ({}) });
    HTMLTextAreaElement.prototype.getBoundingClientRect = rect(100, 96);
    HTMLDivElement.prototype.getBoundingClientRect = rect(0, 200);
    render(<Demo />);
    expect(panel()!.style.top).toBe("200px");
  });

  it("anchor positioning に対応していれば、位置を計算しない", () => {
    vi.stubGlobal("CSS", { supports: () => true });
    render(<Demo />);
    expect(panel()!.style.top).toBe("");
    expect(panel()!.className).toContain("[position-area:block-start_span-inline-end]");
  });

  it("外したときに、入力欄に付けた属性を外す", () => {
    function Removable({ show }: { show: boolean }) {
      const ref = useRef<HTMLTextAreaElement>(null);
      return (
        <>
          <textarea ref={ref} aria-label="メッセージ" />
          {show && <ComposerPanel anchor={ref} open label="コマンド" options={commands} onSelect={() => {}} onClose={() => {}} />}
        </>
      );
    }
    const { rerender } = render(<Removable show />);
    expect(input().hasAttribute("aria-activedescendant")).toBe(true);
    rerender(<Removable show={false} />);
    expect(input().hasAttribute("aria-autocomplete")).toBe(false);
    expect(input().hasAttribute("aria-controls")).toBe(false);
    expect(input().hasAttribute("aria-activedescendant")).toBe(false);
  });
});
