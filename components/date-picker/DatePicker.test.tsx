import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { installPopoverPolyfill, isPopoverOpen } from "../../test/popover.js";
import { parseDate, toDateValue } from "../../lib/date.js";
import { Field } from "../field/Field.js";
import { DatePicker, type DatePickerProps } from "./index.js";

installPopoverPolyfill();

// 選択と、打ち込んだ文字のエラーを外の状態で持ち、Field のエラーは離れたときに出す（docs/form/validation-timing.md）
function PublishDate({ initial = null, onChange, onBlur, ...props }: Partial<DatePickerProps> & { initial?: Date | null }) {
  const [value, setValue] = useState<Date | null>(initial);
  const [typedError, setTypedError] = useState<string | undefined>();
  const [error, setError] = useState<string | undefined>();
  return (
    <form>
      <Field id="due-date" label="期限" error={error}>
        <DatePicker
          value={value}
          onChange={(date, nextError) => {
            setValue(date);
            setTypedError(nextError);
            if (error) setError(nextError);
            onChange?.(date, nextError);
          }}
          onBlur={() => {
            setError(typedError);
            onBlur?.();
          }}
          {...props}
        />
      </Field>
      <input aria-label="外の入力欄" />
    </form>
  );
}

const input = () => screen.getByRole("textbox", { name: "期限" }) as HTMLInputElement;
const trigger = () => screen.getByRole("button", { name: "カレンダーから選ぶ" });
const popover = () => document.querySelector<HTMLElement>("[popover]")!;
const type = (text: string) => fireEvent.change(input(), { target: { value: text } });

function openCalendar() {
  act(() => {
    trigger().focus();
    fireEvent.click(trigger());
  });
}

// 部品の外へフォーカスを移す
function leave() {
  act(() => {
    screen.getByRole("textbox", { name: "外の入力欄" }).focus();
  });
}

beforeEach(() => {
  // 今日を2026年11月30日（月）に固定する
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 10, 30, 10, 0));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("DatePicker", () => {
  it("Field のラベルで入力欄に名前を付け、選んだ日を 2026年11月24日 の形で出す", () => {
    render(<PublishDate initial={new Date(2026, 10, 24)} />);
    expect(input().value).toBe("2026年11月24日");
    expect(input().type).toBe("text");
    expect(trigger().getAttribute("aria-haspopup")).toBe("dialog");
    expect(trigger().getAttribute("aria-expanded")).toBe("false");
    expect(trigger().getAttribute("aria-controls")).toBe(popover().id);
  });

  it("区切りの違う形や全角の数字でも、打ち込んだ日付を読んで onChange で知らせる", () => {
    const onChange = vi.fn();
    render(<PublishDate onChange={onChange} />);
    for (const text of ["2026/12/1", "2026-12-01", "2026.12.1", "20261201", "２０２６／１２／１", "2026年12月1日"]) {
      type(text);
      expect(onChange).toHaveBeenLastCalledWith(new Date(2026, 11, 1), undefined);
    }
  });

  it("読めない文字では null と、どう直せばよいかの文を知らせる", () => {
    const onChange = vi.fn();
    render(<PublishDate onChange={onChange} />);
    type("12/1");
    expect(onChange).toHaveBeenLastCalledWith(null, "日付は、2026/11/30 のように、年、月、日の順に入力してください。");
    type("2026/13/1");
    expect(onChange).toHaveBeenLastCalledWith(null, "日付は、2026/11/30 のように、年、月、日の順に入力してください。");
    type("2027/2/29");
    expect(onChange).toHaveBeenLastCalledWith(null, "2027年2月は28日までです。");
    type("");
    expect(onChange).toHaveBeenLastCalledWith(null, undefined);
  });

  it("min と max の外の日付は、範囲を書いたエラーにする", () => {
    const onChange = vi.fn();
    const { unmount } = render(<PublishDate onChange={onChange} min={new Date(2026, 11, 1)} max={new Date(2027, 2, 31)} />);
    type("2026/11/30");
    expect(onChange).toHaveBeenLastCalledWith(null, "2026年12月1日から2027年3月31日までの日付を入力してください。");
    type("2026/12/1");
    expect(onChange).toHaveBeenLastCalledWith(new Date(2026, 11, 1), undefined);
    unmount();
    render(<PublishDate onChange={onChange} min={new Date(2026, 11, 1)} />);
    type("2026/11/30");
    expect(onChange).toHaveBeenLastCalledWith(null, "2026年12月1日以降の日付を入力してください。");
  });

  it("入力中はエラーを出さず、部品から離れたときに出し、直したらすぐに消す", () => {
    render(<PublishDate />);
    act(() => input().focus());
    type("2026/2/30");
    expect(input().getAttribute("aria-invalid")).toBeNull();
    leave();
    expect(input().getAttribute("aria-invalid")).toBe("true");
    expect(document.getElementById("due-date-error")!.textContent).toBe("2026年2月は28日までです。");
    expect(input().getAttribute("aria-describedby")).toContain("due-date-error");
    type("2026/2/28");
    expect(input().getAttribute("aria-invalid")).toBeNull();
    expect(document.getElementById("due-date-error")).toBeNull();
  });

  it("入力欄からカレンダーを開くボタンへ移っただけでは、離れたとみなさない", () => {
    const onBlur = vi.fn();
    render(<PublishDate onBlur={onBlur} />);
    act(() => input().focus());
    act(() => trigger().focus());
    expect(onBlur).not.toHaveBeenCalled();
    leave();
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it("離れたときに、読めた日付を決まった書き方に直し、読めない文字はそのまま残す", () => {
    render(<PublishDate />);
    act(() => input().focus());
    type("2026/12/1");
    leave();
    expect(input().value).toBe("2026年12月1日");
    act(() => input().focus());
    type("2026/12/");
    leave();
    expect(input().value).toBe("2026/12/");
  });

  it("打ち込んだ途中の文字は、親から戻ってきた値で書き換えない", () => {
    render(<PublishDate initial={new Date(2026, 10, 24)} />);
    type("2026/12/");
    expect(input().value).toBe("2026/12/");
    type("2026/12/0");
    expect(input().value).toBe("2026/12/0");
  });

  it("value が外から変わったら、入力欄の文字をその日付にそろえる", () => {
    const { rerender } = render(<DatePicker aria-label="期限" value={new Date(2026, 10, 24)} onChange={() => {}} />);
    expect(input().value).toBe("2026年11月24日");
    rerender(<DatePicker aria-label="期限" value={new Date(2027, 0, 5)} onChange={() => {}} />);
    expect(input().value).toBe("2027年1月5日");
    rerender(<DatePicker aria-label="期限" value={null} onChange={() => {}} />);
    expect(input().value).toBe("");
  });

  it("変換中は確かめず、確定してから知らせる", () => {
    const onChange = vi.fn();
    render(<PublishDate onChange={onChange} />);
    fireEvent.compositionStart(input());
    type("２０２６／１２／１");
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.compositionEnd(input());
    expect(onChange).toHaveBeenLastCalledWith(new Date(2026, 11, 1), undefined);
  });

  it("ボタンでカレンダーを開き、選んだ日（なければ今日）へフォーカスを移す", () => {
    render(<PublishDate initial={new Date(2026, 10, 24)} />);
    expect(screen.queryByRole("grid")).toBeNull();
    openCalendar();
    expect(isPopoverOpen(popover())).toBe(true);
    expect(trigger().getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("dialog", { name: "カレンダーから選ぶ" })).toBeTruthy();
    expect(document.activeElement?.getAttribute("aria-label")).toBe("2026年11月24日");
  });

  it("日を選ぶと、入力欄に書いて onChange で知らせ、閉じてボタンへフォーカスを戻す", () => {
    const onChange = vi.fn();
    render(<PublishDate onChange={onChange} />);
    openCalendar();
    expect(document.activeElement?.getAttribute("aria-label")).toBe("2026年11月30日");
    act(() => {
      fireEvent.click(screen.getByRole("button", { name: "2026年11月12日" }));
    });
    expect(onChange).toHaveBeenLastCalledWith(new Date(2026, 10, 12), undefined);
    expect(input().value).toBe("2026年11月12日");
    expect(isPopoverOpen(popover())).toBe(false);
    expect(document.activeElement).toBe(trigger());
    expect(screen.queryByRole("grid")).toBeNull();
  });

  it("Esc キーで閉じてボタンへフォーカスを戻し、外へは伝えない", () => {
    const onKeyDown = vi.fn();
    render(
      <div onKeyDown={onKeyDown}>
        <PublishDate />
      </div>,
    );
    openCalendar();
    act(() => {
      fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    });
    expect(isPopoverOpen(popover())).toBe(false);
    expect(document.activeElement).toBe(trigger());
    expect(onKeyDown).not.toHaveBeenCalled();
  });

  it("開き直すと、選んだ日の月から始める", () => {
    render(<PublishDate initial={new Date(2026, 10, 24)} />);
    openCalendar();
    act(() => {
      const next = screen.getByRole("button", { name: "次の月" });
      next.focus();
      fireEvent.click(next);
    });
    expect(screen.getByRole("grid", { name: "2026年12月" })).toBeTruthy();
    act(() => {
      fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    });
    openCalendar();
    expect(document.activeElement?.getAttribute("aria-label")).toBe("2026年11月24日");
  });

  it("カレンダーでは、min と max の外の日を押せない", () => {
    render(<PublishDate min={new Date(2026, 10, 10)} max={new Date(2026, 10, 30)} />);
    openCalendar();
    expect((screen.getByRole("button", { name: "2026年11月9日" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("name を渡すと、選んだ日を 2026-12-01 の形で送る", () => {
    render(<PublishDate name="publishDate" initial={new Date(2026, 11, 1)} />);
    const form = document.querySelector("form")!;
    expect(new FormData(form).get("publishDate")).toBe("2026-12-01");
    type("2026/12/");
    expect(new FormData(form).get("publishDate")).toBe("");
  });

  it("readOnly のときは、入力欄を書き換えられなくし、ボタンを押してもカレンダーを開かない", () => {
    render(<PublishDate readOnly initial={new Date(2026, 11, 1)} />);
    expect(input().readOnly).toBe(true);
    expect(trigger().getAttribute("aria-disabled")).toBe("true");
    openCalendar();
    expect(isPopoverOpen(popover())).toBe(false);
  });

  it("disabled のときは、入力欄を押せなくし、ボタンを押しても開かない", () => {
    render(<PublishDate disabled />);
    expect(input().disabled).toBe(true);
    expect(trigger().getAttribute("aria-disabled")).toBe("true");
    act(() => {
      fireEvent.click(trigger());
    });
    expect(isPopoverOpen(popover())).toBe(false);
  });

  it("名前がないときは、開発時に1回だけ知らせる", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = render(<DatePicker value={null} onChange={() => {}} />);
    rerender(<DatePicker value={null} onChange={() => {}} />);
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });
});

describe("lib/date の parseDate と toDateValue", () => {
  it("年、月、日の順の形だけを読み、その月にない日を見分ける", () => {
    expect(parseDate(" 2028/2/29 ")).toEqual({ date: new Date(2028, 1, 29) });
    expect(parseDate("2026年12月1")).toEqual({ date: new Date(2026, 11, 1) });
    expect(parseDate("2026ー12ー1")).toEqual({ date: new Date(2026, 11, 1) });
    expect(parseDate("1/12/2026")).toEqual({ error: "format" });
    expect(parseDate("0999/1/1")).toEqual({ error: "format" });
    expect(parseDate("2026/4/31")).toEqual({ error: "day", month: new Date(2026, 3, 1) });
    expect(parseDate("2026/1/0")).toEqual({ error: "format" });
  });

  it("toDateValue は、月と日を2桁にそろえる", () => {
    expect(toDateValue(new Date(2026, 0, 5))).toBe("2026-01-05");
  });
});
