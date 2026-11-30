import { fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { addMonths, monthWeeks } from "../../lib/date.js";
import { Calendar, type CalendarProps } from "./index.js";

// 選択を外の状態で持つ
function PublishDate({ initial = null, onChange, ...props }: Partial<CalendarProps> & { initial?: Date | null }) {
  const [value, setValue] = useState<Date | null>(initial);
  return (
    <Calendar
      aria-label="公開日"
      value={value}
      onChange={date => {
        setValue(date);
        onChange?.(date);
      }}
      {...props}
    />
  );
}

const grid = () => screen.getByRole("grid");
const day = (name: string) => screen.getByRole("button", { name });
const monthLabel = () => document.getElementById(grid().getAttribute("aria-labelledby")!)!.textContent;
const key = (name: string, options: { shiftKey?: boolean } = {}) => fireEvent.keyDown(document.activeElement!, { key: name, ...options });
// role="grid" の表の td は、ブラウザでは gridcell になるが、Testing Library の役割の計算は cell のままなので、要素で取る
const cells = (row: HTMLElement) => Array.from(row.querySelectorAll("td"));
const focusedName = () => document.activeElement?.getAttribute("aria-label");

beforeEach(() => {
  // 今日を2026年11月30日（月）に固定する
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 10, 30, 10, 0));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("Calendar", () => {
  it("月の日付を grid に並べ、月の名前で grid に名前を付ける", () => {
    render(<PublishDate />);
    expect(screen.getByRole("group", { name: "公開日" })).toBeTruthy();
    expect(monthLabel()).toBe("2026年11月");
    expect(grid().getAttribute("aria-labelledby")).toBeTruthy();
    // 11月の30日分だけ、日のボタンを描く
    expect(within(grid()).getAllByRole("button")).toHaveLength(30);
    expect(day("2026年11月1日")).toBeTruthy();
  });

  it("週の始まりは日曜で、曜日の見出しは1文字にし、abbr に略さない形を付ける", () => {
    render(<PublishDate />);
    const headers = screen.getAllByRole("columnheader");
    expect(headers.map(h => h.textContent)).toEqual(["日", "月", "火", "水", "木", "金", "土"]);
    expect(headers[0]!.getAttribute("abbr")).toBe("日曜日");
    // 2026年11月1日は日曜なので、1行目の最初の列に来る
    const firstRow = screen.getAllByRole("row")[1]!;
    expect(cells(firstRow)[0]!.textContent).toBe("1");
  });

  it("weekStartsOn={1} で、週の始まりを月曜にする", () => {
    render(<PublishDate weekStartsOn={1} />);
    expect(screen.getAllByRole("columnheader").map(h => h.textContent)).toEqual(["月", "火", "水", "木", "金", "土", "日"]);
    const firstRow = screen.getAllByRole("row")[1]!;
    // 11月1日（日）は、1行目の最後の列に来る
    expect(cells(firstRow)[6]!.textContent).toBe("1");
  });

  it("今日に aria-current=\"date\" を付け、選んだ日のセルに aria-selected を付ける", () => {
    render(<PublishDate initial={new Date(2026, 10, 12)} />);
    expect(day("2026年11月30日").getAttribute("aria-current")).toBe("date");
    expect(day("2026年11月12日").closest("td")!.getAttribute("aria-selected")).toBe("true");
    expect(cells(grid()).filter(cell => cell.getAttribute("aria-selected") === "true")).toHaveLength(1);
  });

  it("日を押すと、その日の 0:00 で onChange を呼び、選択を移す", () => {
    const onChange = vi.fn();
    render(<PublishDate onChange={onChange} />);
    fireEvent.click(day("2026年11月20日"));
    expect(onChange).toHaveBeenCalledWith(new Date(2026, 10, 20));
    expect(day("2026年11月20日").closest("td")!.getAttribute("aria-selected")).toBe("true");
  });

  it("Tabキーで止まるのは、選んだ日（なければ今日）の1つだけ", () => {
    const { unmount } = render(<PublishDate />);
    const tabbable = () => within(grid()).getAllByRole("button").filter(b => b.tabIndex === 0);
    expect(tabbable().map(b => b.getAttribute("aria-label"))).toEqual(["2026年11月30日"]);
    unmount();
    render(<PublishDate initial={new Date(2026, 10, 12)} />);
    expect(tabbable().map(b => b.getAttribute("aria-label"))).toEqual(["2026年11月12日"]);
  });

  it("左右の矢印キーで1日、上下の矢印キーで1週移る", () => {
    render(<PublishDate initial={new Date(2026, 10, 12)} />);
    day("2026年11月12日").focus();
    key("ArrowRight");
    expect(focusedName()).toBe("2026年11月13日");
    key("ArrowLeft");
    key("ArrowLeft");
    expect(focusedName()).toBe("2026年11月11日");
    key("ArrowDown");
    expect(focusedName()).toBe("2026年11月18日");
    key("ArrowUp");
    key("ArrowUp");
    expect(focusedName()).toBe("2026年11月4日");
    // 移っただけでは選ばない
    expect(day("2026年11月12日").closest("td")!.getAttribute("aria-selected")).toBe("true");
  });

  it("月の端を越えると、隣の月を出す", () => {
    render(<PublishDate initial={new Date(2026, 10, 30)} />);
    day("2026年11月30日").focus();
    key("ArrowRight");
    expect(monthLabel()).toBe("2026年12月");
    expect(focusedName()).toBe("2026年12月1日");
    key("ArrowUp");
    expect(monthLabel()).toBe("2026年11月");
    expect(focusedName()).toBe("2026年11月24日");
  });

  it("Home で週の始まり、End で週の終わりへ移る", () => {
    render(<PublishDate initial={new Date(2026, 10, 12)} />);
    day("2026年11月12日").focus();
    key("Home");
    expect(focusedName()).toBe("2026年11月8日");
    key("End");
    expect(focusedName()).toBe("2026年11月14日");
  });

  it("週の始まりが月曜なら、Home と End も月曜から日曜で数える", () => {
    render(<PublishDate initial={new Date(2026, 10, 12)} weekStartsOn={1} />);
    day("2026年11月12日").focus();
    key("Home");
    expect(focusedName()).toBe("2026年11月9日");
    key("End");
    expect(focusedName()).toBe("2026年11月15日");
  });

  it("PageUp と PageDown で1か月、Shift を押しながらなら1年移り、ない日は月末にそろえる", () => {
    render(<PublishDate initial={new Date(2027, 0, 31)} />);
    day("2027年1月31日").focus();
    key("PageDown");
    expect(focusedName()).toBe("2027年2月28日");
    key("PageUp");
    expect(focusedName()).toBe("2027年1月28日");
    key("PageDown", { shiftKey: true });
    expect(focusedName()).toBe("2028年1月28日");
    key("PageUp", { shiftKey: true });
    expect(focusedName()).toBe("2027年1月28日");
  });

  it("前の月と次の月のボタンで月を移り、フォーカスはボタンに残す", () => {
    render(<PublishDate initial={new Date(2026, 10, 12)} />);
    const next = screen.getByRole("button", { name: "次の月" });
    next.focus();
    fireEvent.click(next);
    expect(monthLabel()).toBe("2026年12月");
    expect(document.activeElement).toBe(next);
    // 移った月では、同じ日がTabキーで止まる日になる
    expect(day("2026年12月12日").tabIndex).toBe(0);
    fireEvent.click(screen.getByRole("button", { name: "前の月" }));
    fireEvent.click(screen.getByRole("button", { name: "前の月" }));
    expect(monthLabel()).toBe("2026年10月");
  });

  it("min と max の外の日は押せず、矢印キーでも範囲の端で止まる", () => {
    const onChange = vi.fn();
    render(<PublishDate onChange={onChange} initial={new Date(2026, 10, 12)} min={new Date(2026, 10, 10)} max={new Date(2026, 10, 20)} />);
    expect((day("2026年11月9日") as HTMLButtonElement).disabled).toBe(true);
    expect((day("2026年11月21日") as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(day("2026年11月9日"));
    expect(onChange).not.toHaveBeenCalled();
    day("2026年11月12日").focus();
    key("ArrowUp");
    expect(focusedName()).toBe("2026年11月10日");
    key("ArrowLeft");
    expect(focusedName()).toBe("2026年11月10日");
    key("PageDown");
    expect(focusedName()).toBe("2026年11月20日");
    expect(monthLabel()).toBe("2026年11月");
  });

  it("選べる日のない月へは移れず、月を移るボタンは aria-disabled にしてフォーカスを保つ", () => {
    render(<PublishDate initial={new Date(2026, 10, 12)} min={new Date(2026, 10, 1)} max={new Date(2026, 11, 31)} />);
    const prev = screen.getByRole("button", { name: "前の月" });
    expect(prev.getAttribute("aria-disabled")).toBe("true");
    expect((prev as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(prev);
    expect(monthLabel()).toBe("2026年11月");
    const next = screen.getByRole("button", { name: "次の月" });
    next.focus();
    fireEvent.click(next);
    expect(monthLabel()).toBe("2026年12月");
    expect(next.getAttribute("aria-disabled")).toBe("true");
    expect(document.activeElement).toBe(next);
  });

  it("前の月へ移ると、範囲の端の日へそろえる", () => {
    render(<PublishDate initial={new Date(2026, 11, 5)} min={new Date(2026, 10, 20)} />);
    fireEvent.click(screen.getByRole("button", { name: "前の月" }));
    expect(monthLabel()).toBe("2026年11月");
    expect(day("2026年11月20日").tabIndex).toBe(0);
  });

  it("value が外から変わったら、その日の月を出す", () => {
    const { rerender } = render(<Calendar value={new Date(2026, 10, 12)} onChange={() => {}} />);
    expect(monthLabel()).toBe("2026年11月");
    rerender(<Calendar value={new Date(2027, 2, 3)} onChange={() => {}} />);
    expect(monthLabel()).toBe("2027年3月");
    expect(day("2027年3月3日").closest("td")!.getAttribute("aria-selected")).toBe("true");
  });

  it("名前を渡さないときは、group の役割を付けない", () => {
    render(<Calendar value={null} onChange={() => {}} />);
    expect(screen.queryByRole("group")).toBeNull();
  });
});

describe("lib/date", () => {
  it("monthWeeks は、月を4〜6行に並べ、月の外の日を null にする", () => {
    // 2026年2月は日曜に始まり28日なので、日曜始まりではちょうど4行
    expect(monthWeeks(new Date(2026, 1, 10), 0)).toHaveLength(4);
    // 2026年8月は土曜に始まり31日なので、日曜始まりでは6行
    const august = monthWeeks(new Date(2026, 7, 1), 0);
    expect(august).toHaveLength(6);
    expect(august[0]!.slice(0, 6).every(d => d === null)).toBe(true);
    expect(august[5]!.map(d => d?.getDate() ?? null)).toEqual([30, 31, null, null, null, null, null]);
  });

  it("addMonths は、移った先にない日を月末にそろえ、うるう年を数える", () => {
    expect(addMonths(new Date(2028, 0, 31), 1)).toEqual(new Date(2028, 1, 29));
    expect(addMonths(new Date(2026, 2, 31), -1)).toEqual(new Date(2026, 1, 28));
    expect(addMonths(new Date(2026, 10, 15), 14)).toEqual(new Date(2028, 0, 15));
  });
});
