import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { installPopoverPolyfill, isPopoverOpen } from "../../test/popover.js";
import { Field } from "../field/Field.js";
import { Combobox, type ComboboxOption } from "./Combobox.js";

installPopoverPolyfill();

const members: ComboboxOption[] = [
  { value: "yamada", label: "山田 太郎" },
  { value: "sato", label: "佐藤 花子" },
  { value: "suzuki", label: "鈴木 一郎" },
  { value: "tanaka", label: "田中 ABC" },
];

const input = () => screen.getByRole<HTMLInputElement>("combobox", { name: "担当者" });
const list = () => document.querySelector<HTMLElement>("[popover]");
const isOpen = () => isPopoverOpen(list());
const optionNames = () => screen.queryAllByRole("option").map(option => option.textContent);
const activeOption = () => {
  const id = input().getAttribute("aria-activedescendant");
  return id ? document.getElementById(id)?.textContent : undefined;
};

function type(text: string) {
  act(() => {
    input().focus();
    fireEvent.change(input(), { target: { value: text } });
  });
}

function key(name: string, init: KeyboardEventInit = {}) {
  act(() => {
    fireEvent.keyDown(input(), { key: name, ...init });
  });
}

describe("Combobox", () => {
  it("role=combobox の入力欄に、一覧を結ぶ aria-* を付ける", () => {
    render(<Combobox aria-label="担当者" options={members} />);
    expect(input().getAttribute("aria-autocomplete")).toBe("list");
    expect(input().getAttribute("aria-expanded")).toBe("false");
    const listbox = document.getElementById(input().getAttribute("aria-controls")!);
    expect(listbox?.getAttribute("role")).toBe("listbox");
    expect(input().getAttribute("autocomplete")).toBe("off");
  });

  it("入力すると一覧を開き、部分一致で絞り、先頭の候補を指す", () => {
    render(<Combobox aria-label="担当者" options={members} />);
    type("田");
    expect(isOpen()).toBe(true);
    expect(input().getAttribute("aria-expanded")).toBe("true");
    expect(optionNames()).toEqual(["山田 太郎", "田中 ABC"]);
    expect(activeOption()).toBe("山田 太郎");
  });

  it("既定の絞り方は、全角と半角、大文字と小文字を区別しない", () => {
    render(<Combobox aria-label="担当者" options={members} />);
    type("ａｂｃ");
    expect(optionNames()).toEqual(["田中 ABC"]);
  });

  it("絞り方を関数で渡せる", () => {
    render(<Combobox aria-label="担当者" options={members} filter={(option, query) => option.value.startsWith(query)} />);
    type("s");
    expect(optionNames()).toEqual(["佐藤 花子", "鈴木 一郎"]);
  });

  it("下矢印キーで開き、矢印キーで候補を移り、端では反対の端へ回る", () => {
    render(<Combobox aria-label="担当者" options={members} />);
    act(() => input().focus());
    key("ArrowDown");
    expect(isOpen()).toBe(true);
    expect(activeOption()).toBe("山田 太郎");
    key("ArrowUp");
    expect(activeOption()).toBe("田中 ABC");
    key("ArrowDown");
    expect(activeOption()).toBe("山田 太郎");
    key("ArrowDown");
    expect(activeOption()).toBe("佐藤 花子");
    expect(document.activeElement).toBe(input());
  });

  it("Enter キーで指した候補を選び、一覧を閉じ、onChange で value を知らせる", () => {
    const onChange = vi.fn();
    render(<Combobox aria-label="担当者" options={members} onChange={onChange} />);
    type("佐藤");
    key("Enter");
    expect(onChange).toHaveBeenCalledWith("sato");
    expect(input().value).toBe("佐藤 花子");
    expect(isOpen()).toBe(false);
    expect(input().hasAttribute("aria-activedescendant")).toBe(false);
  });

  it("開いている間の Enter キーでは、フォームを送信しない", () => {
    const onSubmit = vi.fn((e: { preventDefault: () => void }) => e.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Combobox aria-label="担当者" options={members} />
      </form>,
    );
    type("佐藤");
    const event = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
    act(() => {
      input().dispatchEvent(event);
    });
    expect(event.defaultPrevented).toBe(true);
  });

  it("候補を押して選ぶ", () => {
    const onChange = vi.fn();
    render(<Combobox aria-label="担当者" options={members} onChange={onChange} />);
    act(() => {
      fireEvent.click(input());
    });
    expect(isOpen()).toBe(true);
    act(() => {
      fireEvent.click(screen.getByRole("option", { name: "鈴木 一郎" }));
    });
    expect(onChange).toHaveBeenCalledWith("suzuki");
    expect(input().value).toBe("鈴木 一郎");
    expect(isOpen()).toBe(false);
  });

  it("選んだ後に開くと、すべての候補を出し、選んでいる候補を指して印を付ける", () => {
    render(<Combobox aria-label="担当者" options={members} defaultValue="suzuki" />);
    expect(input().value).toBe("鈴木 一郎");
    act(() => input().focus());
    key("ArrowDown");
    expect(optionNames()).toHaveLength(4);
    expect(activeOption()).toBe("鈴木 一郎");
    const check = screen.getByRole("option", { name: "鈴木 一郎" }).querySelector("svg")!;
    expect(check.getAttribute("class")).not.toContain("invisible");
    expect(screen.getByRole("option", { name: "山田 太郎" }).querySelector("svg")!.getAttribute("class")).toContain("invisible");
  });

  it("Esc キーで一覧を閉じ、入力した文字を取り消す。ダイアログへは伝えない", () => {
    const onParentKeyDown = vi.fn();
    render(
      <div onKeyDown={onParentKeyDown}>
        <Combobox aria-label="担当者" options={members} defaultValue="yamada" />
      </div>,
    );
    type("佐");
    key("Escape");
    expect(isOpen()).toBe(false);
    expect(input().value).toBe("山田 太郎");
    expect(onParentKeyDown).not.toHaveBeenCalled();
    // 閉じている間の Esc キーは、外へ伝える（ダイアログを閉じられる）
    key("Escape");
    expect(onParentKeyDown).toHaveBeenCalledTimes(1);
  });

  it("かな漢字の変換中は、矢印キー、Enter キー、Esc キーを変換に任せ、確定してから絞る", () => {
    const onChange = vi.fn();
    render(<Combobox aria-label="担当者" options={members} onChange={onChange} />);
    act(() => {
      input().focus();
      fireEvent.compositionStart(input());
      fireEvent.change(input(), { target: { value: "さとう" } });
    });
    // 変換中の読みでは絞らない（0件にならない）
    expect(optionNames()).toHaveLength(4);
    key("Enter", { isComposing: true });
    key("Escape", { isComposing: true });
    expect(onChange).not.toHaveBeenCalled();
    expect(isOpen()).toBe(true);
    act(() => {
      fireEvent.change(input(), { target: { value: "佐藤" } });
      fireEvent.compositionEnd(input());
    });
    expect(optionNames()).toEqual(["佐藤 花子"]);
    // Safari は、変換を終えたキーの keydown を compositionend の後に、keyCode 229 で送る
    key("Enter", { keyCode: 229 });
    key("Escape", { keyCode: 229 });
    expect(onChange).not.toHaveBeenCalled();
    expect(isOpen()).toBe(true);
    key("Enter");
    expect(onChange).toHaveBeenCalledWith("sato");
  });

  it("0件のときは、一覧に文を出し、読み上げにも伝える", () => {
    render(<Combobox aria-label="担当者" options={members} emptyMessage="一致する人がいません。" />);
    type("該当なし");
    expect(optionNames()).toEqual([]);
    expect(input().hasAttribute("aria-activedescendant")).toBe(false);
    expect(screen.getByRole("status").textContent).toBe("一致する人がいません。");
    // Enter キーを押しても、何も選ばない
    key("Enter");
    expect(isOpen()).toBe(true);
  });

  it("離れたときに、候補にない文字は選んでいる候補の名前に戻し、空なら選ぶのをやめる", () => {
    const onChange = vi.fn();
    render(<Combobox aria-label="担当者" options={members} defaultValue="yamada" onChange={onChange} />);
    type("存在しない人");
    act(() => input().blur());
    expect(isOpen()).toBe(false);
    expect(input().value).toBe("山田 太郎");
    expect(onChange).not.toHaveBeenCalled();
    type("");
    act(() => input().blur());
    expect(input().value).toBe("");
    expect(onChange).toHaveBeenCalledWith(null);
  });

  it("離れたときに、名前とそろう候補があれば選ぶ", () => {
    const onChange = vi.fn();
    render(<Combobox aria-label="担当者" options={members} onChange={onChange} />);
    type("田中 abc");
    act(() => input().blur());
    expect(onChange).toHaveBeenCalledWith("tanaka");
    expect(input().value).toBe("田中 ABC");
  });

  it("readOnly のときは、押しても矢印キーでも一覧を開かず、値を変えない", () => {
    const onChange = vi.fn();
    render(<Combobox aria-label="担当者" readOnly options={members} defaultValue="sato" onChange={onChange} />);
    expect(input().readOnly).toBe(true);
    act(() => {
      input().focus();
      fireEvent.click(input());
    });
    key("ArrowDown");
    key("Enter");
    expect(isOpen()).toBe(false);
    expect(input().value).toBe("佐藤 花子");
    expect(onChange).not.toHaveBeenCalled();
  });

  describe("選べない候補（disabled）", () => {
    // 先頭と3つ目を選べなくする
    const withDisabled: ComboboxOption[] = [
      { value: "yamada", label: "山田 太郎", disabled: true },
      { value: "sato", label: "佐藤 花子" },
      { value: "suzuki", label: "鈴木 一郎", disabled: true },
      { value: "tanaka", label: "田中 ABC" },
    ];

    it("一覧に残し、aria-disabled を付ける", () => {
      render(<Combobox aria-label="担当者" options={withDisabled} />);
      act(() => {
        fireEvent.click(input());
      });
      expect(optionNames()).toEqual(["山田 太郎", "佐藤 花子", "鈴木 一郎", "田中 ABC"]);
      expect(screen.getByRole("option", { name: "山田 太郎" }).getAttribute("aria-disabled")).toBe("true");
      expect(screen.getByRole("option", { name: "佐藤 花子" }).hasAttribute("aria-disabled")).toBe(false);
    });

    it("矢印キーでは、選べない候補を飛ばし、端では反対の端の選べる候補へ回る", () => {
      render(<Combobox aria-label="担当者" options={withDisabled} />);
      act(() => input().focus());
      key("ArrowDown");
      expect(activeOption()).toBe("佐藤 花子");
      key("ArrowDown");
      expect(activeOption()).toBe("田中 ABC");
      key("ArrowDown");
      expect(activeOption()).toBe("佐藤 花子");
      key("ArrowUp");
      expect(activeOption()).toBe("田中 ABC");
    });

    it("上矢印キーで開くと、選べる最後の候補を指す", () => {
      render(<Combobox aria-label="担当者" options={withDisabled.slice(0, 3)} />);
      act(() => input().focus());
      key("ArrowUp");
      expect(activeOption()).toBe("佐藤 花子");
    });

    it("絞ったときは、選べる先頭の候補を指し、選べる候補がなければどれも指さない", () => {
      render(<Combobox aria-label="担当者" options={withDisabled} />);
      type("田");
      expect(optionNames()).toEqual(["山田 太郎", "田中 ABC"]);
      expect(activeOption()).toBe("田中 ABC");
      type("鈴木");
      expect(activeOption()).toBeUndefined();
      key("ArrowDown");
      expect(activeOption()).toBeUndefined();
    });

    it("押しても選ばず、一覧も閉じない", () => {
      const onChange = vi.fn();
      render(<Combobox aria-label="担当者" options={withDisabled} onChange={onChange} />);
      act(() => {
        fireEvent.click(input());
      });
      act(() => {
        fireEvent.click(screen.getByRole("option", { name: "鈴木 一郎" }));
      });
      expect(onChange).not.toHaveBeenCalled();
      expect(input().value).toBe("");
      expect(isOpen()).toBe(true);
    });

    it("離れたときに、選べない候補の名前と同じ文字でも選ばない", () => {
      const onChange = vi.fn();
      render(<Combobox aria-label="担当者" options={withDisabled} onChange={onChange} />);
      type("山田 太郎");
      act(() => input().blur());
      expect(onChange).not.toHaveBeenCalled();
      expect(input().value).toBe("");
    });
  });

  it("value を渡すと、外から変えた値に入力欄をそろえる", () => {
    function Controlled() {
      const [value, setValue] = useState<string | null>("yamada");
      return (
        <>
          <Combobox aria-label="担当者" options={members} value={value} onChange={setValue} />
          <button type="button" onClick={() => setValue("sato")}>佐藤さんにする</button>
        </>
      );
    }
    render(<Controlled />);
    expect(input().value).toBe("山田 太郎");
    act(() => {
      fireEvent.click(screen.getByRole("button", { name: "佐藤さんにする" }));
    });
    expect(input().value).toBe("佐藤 花子");
  });

  it("name を渡すと、選んだ value をフォームで送る", () => {
    const { container } = render(<Combobox aria-label="担当者" name="assignee" options={members} defaultValue="sato" />);
    const hidden = container.querySelector<HTMLInputElement>('input[type="hidden"]')!;
    expect(hidden.name).toBe("assignee");
    expect(hidden.value).toBe("sato");
    expect(input().name).toBe("");
  });

  it("Field と組み合わせると、ラベル、エラーを入力欄に結び、一覧にもラベルの名前を付ける", () => {
    render(
      <Field id="assignee" label="担当者" error="担当者を選択してください。">
        <Combobox options={members} />
      </Field>,
    );
    const field = screen.getByRole<HTMLInputElement>("combobox", { name: "担当者" });
    expect(field.getAttribute("aria-invalid")).toBe("true");
    expect(field.getAttribute("aria-describedby")).toBe("assignee-error");
    act(() => {
      fireEvent.click(field);
    });
    expect(screen.getByRole("listbox").getAttribute("aria-label")).toBe("担当者");
  });

  it("className は入力欄ではなく外側の要素に付け、矢印のアイコンを読み上げから外す", () => {
    const { container } = render(<Combobox aria-label="担当者" options={members} className="mt-4" />);
    expect((container.firstChild as HTMLElement).className).toContain("mt-4");
    expect(input().className).not.toContain("mt-4");
    expect(input().className).toContain("min-h-11");
    expect(input().className).toContain("text-base");
    expect(container.querySelector("svg")!.getAttribute("aria-hidden")).toBe("true");
  });

  it("名前のないまま描くと、1回だけ知らせる", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = render(<Combobox options={members} />);
    rerender(<Combobox options={members} />);
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });
});
