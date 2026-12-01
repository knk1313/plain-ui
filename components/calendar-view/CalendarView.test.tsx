import { fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { CalendarView, type CalendarEvent, type CalendarViewMode, type CalendarViewProps } from "./index.js";

const events: CalendarEvent[] = [
  { id: "1", title: "定例会議", start: new Date(2026, 11, 1, 10, 0), end: new Date(2026, 11, 1, 11, 0) },
  { id: "2", title: "社外研修", start: new Date(2026, 11, 7), end: new Date(2026, 11, 9), allDay: true },
  { id: "3", title: "採用面接", start: new Date(2026, 11, 8, 16, 0) },
  { id: "4", title: "契約書の確認", start: new Date(2026, 11, 8, 13, 0) },
  { id: "5", title: "定例会議", start: new Date(2026, 11, 8, 10, 0) },
  { id: "6", title: "夜間の作業", start: new Date(2026, 11, 10, 22, 0), end: new Date(2026, 11, 11, 0, 0) },
];

// 表示の期間と日を外の状態で持つ
function Schedule({ initialView = "month", initialDate = new Date(2026, 11, 1), ...props }: Partial<CalendarViewProps> & { initialView?: CalendarViewMode; initialDate?: Date }) {
  const [view, setView] = useState(initialView);
  const [date, setDate] = useState(initialDate);
  return <CalendarView view={view} onViewChange={setView} date={date} onDateChange={setDate} events={events} {...props} />;
}

// jsdom は Tailwind の CSS を読まないので、表と一覧の両方が見える。どちらかの中で探す
const table = () => screen.getByRole("table");
const list = () => table().parentElement!.nextElementSibling as HTMLElement;
const title = () => document.getElementById(table().getAttribute("aria-labelledby")!)!.textContent;
// セルの中の、読み上げ用の日付で日のセルを探す
const cell = (name: string) => within(table()).getByText(name).closest("td")!;

beforeEach(() => {
  // 今日を2026年12月1日（火）に固定する
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 1, 9, 0));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("CalendarView", () => {
  it("月の表示では、曜日を列の見出しにし、abbr に略さない形を付ける。表には期間の名前を付ける", () => {
    render(<Schedule />);
    expect(title()).toBe("2026年12月");
    const headers = within(table()).getAllByRole("columnheader");
    expect(headers.map(h => h.textContent)).toEqual(["日", "月", "火", "水", "木", "金", "土"]);
    expect(headers[0]!.getAttribute("abbr")).toBe("日曜日");
    // 日のセルには、読み上げ用に日付の全体を書く
    expect(cell("2026年12月31日")).toBeTruthy();
  });

  it("weekStartsOn={1} で、週の始まりを月曜にする", () => {
    render(<Schedule weekStartsOn={1} />);
    expect(within(table()).getAllByRole("columnheader").map(h => h.textContent)).toEqual(["月", "火", "水", "木", "金", "土", "日"]);
  });

  it("今日のセルに aria-current=\"date\" を付ける", () => {
    render(<Schedule />);
    expect(cell("2026年12月1日").getAttribute("aria-current")).toBe("date");
    expect(table().querySelectorAll('[aria-current="date"]')).toHaveLength(1);
  });

  it("何日かにまたがる予定は、またがる日ごとに出す。翌日の 0:00 に終わる予定は、前の日だけに出す", () => {
    render(<Schedule />);
    for (const day of [7, 8, 9]) expect(within(cell(`2026年12月${day}日`)).getByText("社外研修")).toBeTruthy();
    expect(within(cell("2026年12月10日")).getByText("夜間の作業")).toBeTruthy();
    expect(within(cell("2026年12月11日")).queryByText("夜間の作業")).toBeNull();
  });

  it("1日に4件以上あるときは、終日の予定と早い順に2件を出し、「ほか◯件」にする", () => {
    render(<Schedule />);
    const day = cell("2026年12月8日");
    expect(within(day).getAllByRole("listitem").map(item => item.textContent)).toEqual(["社外研修", "10:00 定例会議", "ほか2件。2026年12月8日を含む週を表示する"]);
  });

  it("「ほか◯件」を押すと、その日を含む週の表示に移り、その日の列の見出しへフォーカスを移す", () => {
    render(<Schedule onEventClick={() => {}} />);
    fireEvent.click(within(cell("2026年12月8日")).getByRole("button", { name: /ほか2件/ }));
    expect(title()).toBe("2026年12月6日〜12月12日");
    const header = within(table()).getByRole("columnheader", { name: "2026年12月8日火曜日" });
    expect(document.activeElement).toBe(header);
    // 週の表示では、その日の予定をすべて並べ、時刻のない予定は「終日」と書く
    const column = table().querySelectorAll("tbody td")[2]!;
    expect(within(column as HTMLElement).getAllByRole("button").map(b => b.textContent)).toEqual(["終日 社外研修", "10:00 定例会議", "13:00 契約書の確認", "16:00 採用面接"]);
  });

  it("予定を押すと、その予定で onEventClick を呼ぶ", () => {
    const onEventClick = vi.fn();
    render(<Schedule onEventClick={onEventClick} />);
    fireEvent.click(within(cell("2026年12月8日")).getByRole("button", { name: "10:00 定例会議" }));
    expect(onEventClick).toHaveBeenCalledWith(events[4]);
  });

  it("onEventClick を省くと、予定をボタンにしない", () => {
    render(<Schedule />);
    expect(within(cell("2026年12月7日")).queryByRole("button")).toBeNull();
    expect(within(cell("2026年12月7日")).getByText("社外研修")).toBeTruthy();
  });

  it("前と次のボタンで、月の表示なら1か月、週の表示なら1週移る。「今日」で今日に戻る", () => {
    render(<Schedule onEventClick={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "次の月" }));
    expect(title()).toBe("2027年1月");
    fireEvent.click(screen.getByRole("radio", { name: "週" }));
    expect(title()).toBe("2026年12月27日〜2027年1月2日");
    fireEvent.click(screen.getByRole("button", { name: "前の週" }));
    expect(title()).toBe("2026年12月20日〜12月26日");
    fireEvent.click(screen.getByRole("button", { name: "今日" }));
    expect(title()).toBe("2026年11月29日〜12月5日");
  });

  it("狭い幅の一覧には、予定のある日だけを、日付と時刻つきで並べる", () => {
    render(<Schedule onEventClick={() => {}} />);
    const days = Array.from(list().querySelectorAll(":scope > ul > li"));
    expect(days.map(day => day.querySelector("p")!.textContent)).toEqual([
      "2026年12月1日（火）今日",
      "2026年12月7日（月）",
      "2026年12月8日（火）",
      "2026年12月9日（水）",
      "2026年12月10日（木）",
    ]);
    expect(within(days[2] as HTMLElement).getAllByRole("button").map(b => b.textContent)).toEqual(["終日 社外研修", "10:00 定例会議", "13:00 契約書の確認", "16:00 採用面接"]);
  });

  it("狭い幅の一覧で、今日に「今日」と aria-current=\"date\" を付ける。予定がなければ、ないと書く", () => {
    const { unmount } = render(<Schedule initialView="week" initialDate={new Date(2026, 11, 1)} />);
    const today = list().querySelector('[aria-current="date"]')!;
    expect(today.querySelector("p")!.textContent).toBe("2026年12月1日（火）今日");
    unmount();
    render(<Schedule initialDate={new Date(2027, 0, 1)} />);
    expect(list().textContent).toBe("この月の予定はありません。");
  });
});
