import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { installPopoverPolyfill, isPopoverOpen } from "../../test/popover.js";
import { ContributionChart, type ContributionChartProps } from "./ContributionChart.js";

installPopoverPolyfill();

// jsdom は大きさを測らないので、置いた場所の幅を600pxにする
const clientWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientWidth");
beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get: () => 600 });
});
afterAll(() => {
  if (clientWidth) Object.defineProperty(HTMLElement.prototype, "clientWidth", clientWidth);
});
afterEach(() => {
  vi.restoreAllMocks();
});

function tooltip() {
  return document.querySelector<HTMLElement>("[popover]");
}

function hover(x: number, y: number) {
  const target = document.querySelector<SVGRectElement>('svg rect[fill="transparent"]')!;
  act(() => {
    fireEvent.pointerMove(target, { clientX: x, clientY: y, pointerType: "mouse" });
  });
}

function tableRows(name: string) {
  const table = screen.getByRole("table", { name });
  return {
    headers: within(table).getAllByRole("columnheader").map(cell => cell.textContent),
    rows: within(table).getAllByRole("row").slice(1).map(row => [...row.children].map(cell => cell.textContent)),
  };
}

// 2026年11月4日は水曜日。日曜始まりの週では、最初の週の4番目（添え字3）の行になる
const start = new Date(2026, 10, 4);
const props: ContributionChartProps = {
  label: "日ごとの更新",
  description: "平日はほぼ毎日更新しています。",
  start,
  values: [3, 0, null, 8, 12, 1, 5, 20, 2, 4],
  unit: "件",
  valueLabel: "更新の数",
};

const cells = () => [...document.querySelectorAll<SVGRectElement>("svg[width] rect")].filter(rect => /fill-heatmap-|stroke-muted-foreground/.test(rect.getAttribute("class") ?? ""));

describe("ContributionChart", () => {
  it("図に、名前と要点の説明を結び、図は読み上げから外す", () => {
    render(<ContributionChart {...props} />);
    const figure = screen.getByRole("figure", { name: "日ごとの更新" });
    expect(document.getElementById(figure.getAttribute("aria-describedby") ?? "")?.textContent).toBe("平日はほぼ毎日更新しています。");
    expect(document.querySelector("svg[width]")?.getAttribute("aria-hidden")).toBe("true");
  });

  it("日を、週を列、曜日を行にしたマスに置き、範囲の外の日は描かない", () => {
    render(<ContributionChart {...props} />);
    const all = cells();
    expect(all).toHaveLength(10);
    // 最初の日（水曜日）は1列目の4行目。セルは12px、間は4px
    expect(all[0]?.getAttribute("y")).toBe(String(3 * 16));
    // 4日目（土曜日）の次の日（日曜日）は、2列目の1行目
    expect(Number(all[4]?.getAttribute("x"))).toBe(Number(all[0]?.getAttribute("x")) + 16);
    expect(all[4]?.getAttribute("y")).toBe("0");
  });

  it("値を HeatmapChart と同じ段で塗り、記録していない日は枠だけを描き、凡例に段と「値なし」を出す", () => {
    render(<ContributionChart {...props} />);
    // 最大が20なので1段は5。0〜5、5〜10、…
    expect(cells().map(rect => rect.getAttribute("class"))).toEqual([
      "fill-heatmap-1",
      "fill-heatmap-1",
      "stroke-muted-foreground",
      "fill-heatmap-2",
      "fill-heatmap-3",
      "fill-heatmap-1",
      "fill-heatmap-2",
      "fill-heatmap-5",
      "fill-heatmap-1",
      "fill-heatmap-1",
    ]);
    const legend = screen.getByRole("list", { name: "凡例" });
    expect(within(legend).getAllByRole("listitem").map(item => item.textContent)).toEqual(["0〜5", "5〜10", "10〜15", "15〜20", "20〜25", "値なし"]);
    expect(screen.getByText("更新の数（件）")).not.toBeNull();
  });

  it("月の名前と、表示している期間を書く", () => {
    render(<ContributionChart {...props} />);
    const texts = [...document.querySelectorAll("svg text")].map(text => text.textContent);
    expect(texts).toContain("11月");
    expect(texts).toContain("2026年11月4日〜11月13日");
    // 曜日の名前は、1つおきに書く
    expect(texts).toContain("月");
    expect(texts).not.toContain("日");
  });

  it("図の右端からはみ出す月の名前は書かない", () => {
    // 2027年1月1日は最後の列（x = 20 + 35 × 16 = 580）にあり、「2027年1月」を書くと幅600pxをはみ出す
    render(<ContributionChart {...props} start={new Date(2026, 2, 1)} values={Array.from({ length: 308 }, () => 1)} />);
    const texts = [...document.querySelectorAll("svg text")].map(text => text.textContent);
    expect(texts).toContain("12月");
    expect(texts).not.toContain("2027年1月");
  });

  it("値の表は、週を行、曜日を列にし、範囲の外の日は「—」、記録していない日は「値なし」と書く", () => {
    render(<ContributionChart {...props} />);
    fireEvent.click(screen.getByRole("button", { name: "表で見る" }));
    const { headers, rows } = tableRows("日ごとの更新");
    expect(headers).toEqual(["週", "日曜日", "月曜日", "火曜日", "水曜日", "木曜日", "金曜日", "土曜日"]);
    expect(rows).toEqual([
      ["2026年11月1日〜", "—", "—", "—", "3件", "0件", "値なし", "8件"],
      ["2026年11月8日〜", "12件", "1件", "5件", "20件", "2件", "4件", "—"],
    ]);
  });

  it("tableRowLimit を指定すると、値の表に新しい週だけを残し、省いた数を書く", () => {
    // 3週にまたがる21日分のデータ（2026年11月1日は日曜日）
    render(<ContributionChart {...props} start={new Date(2026, 10, 1)} values={Array.from({ length: 21 }, (_, i) => i)} tableRowLimit={2} />);
    fireEvent.click(screen.getByRole("button", { name: "表で見る" }));
    const { rows } = tableRows("日ごとの更新");
    expect(rows).toHaveLength(2);
    expect(rows[0]?.[0]).toBe("2026年11月8日〜");
    expect(rows[1]?.[0]).toBe("2026年11月15日〜");
    expect(screen.getByText("直近2週を表示")).not.toBeNull();
  });

  it("integer を指定すると、段の幅を整数にする", () => {
    render(<ContributionChart {...props} integer values={[0, 1, 2]} />);
    const legend = screen.getByRole("list", { name: "凡例" });
    expect(within(legend).getAllByRole("listitem").map(item => item.textContent)).toEqual(["0", "1", "2"]);
  });

  it("tableToggle を false にすると、ボタンを出さず図のまま、値の表は sr-only で残す", () => {
    render(<ContributionChart {...props} tableToggle={false} />);
    expect(screen.queryByRole("button", { name: "表で見る" })).toBeNull();
    expect(document.querySelector("svg[width]")).not.toBeNull();
    const table = screen.getByRole("table", { name: "日ごとの更新" });
    expect(table.closest(".sr-only")).not.toBeNull();
  });

  it("title を false にすると、名前と説明を見た目から消す", () => {
    render(<ContributionChart {...props} title={false} />);
    const label = screen.getByText("日ごとの更新");
    expect(label.className).toContain("sr-only");
    const figure = screen.getByRole("figure", { name: "日ごとの更新" });
    const description = document.getElementById(figure.getAttribute("aria-describedby") ?? "");
    expect(description?.className).toContain("sr-only");
  });

  it("週の始まりを月曜にできる", () => {
    render(<ContributionChart {...props} weekStartsOn={1} />);
    // 水曜日は、月曜始まりの週では3行目
    expect(cells()[0]?.getAttribute("y")).toBe(String(2 * 16));
  });

  it("マウスを乗せた日の日付と値をツールチップに出し、Esc キーで消す", () => {
    render(<ContributionChart {...props} />);
    const first = cells()[0]!;
    hover(Number(first.getAttribute("x")) + 6, Number(first.getAttribute("y")) + 6);
    expect(isPopoverOpen(tooltip())).toBe(true);
    expect(tooltip()?.textContent).toContain("2026年11月4日（水）");
    expect(tooltip()?.textContent).toContain("更新の数3件");
    act(() => {
      fireEvent.keyDown(document, { key: "Escape" });
    });
    expect(isPopoverOpen(tooltip())).toBe(false);
  });

  it("幅に収まらない古い週は省き、表示している期間を書く", () => {
    render(<ContributionChart {...props} start={new Date(2025, 10, 4)} values={Array.from({ length: 365 }, () => 1)} />);
    // 600px から曜日の名前（12 + 8）を引いた幅に、16px の列が36本
    expect(new Set(cells().map(rect => rect.getAttribute("x"))).size).toBe(36);
    const texts = [...document.querySelectorAll("svg text")].map(text => text.textContent);
    expect(texts.some(text => text?.endsWith("を表示"))).toBe(true);
  });

  it("値が1つもないときは、図と切り替えの代わりに文を出す", () => {
    render(<ContributionChart {...props} values={[]} emptyMessage="まだ更新の記録がありません。" />);
    expect(screen.getByText("まだ更新の記録がありません。")).not.toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("負の値は、開発時に知らせる", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<ContributionChart {...props} values={[1, -2]} />);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("「表で見る」と「グラフで見る」は同じボタンで、押すたびに名前を替え、フォーカスを残して図と表を切り替える", () => {
    render(<ContributionChart {...props} />);
    const toggle = screen.getByRole("button", { name: "表で見る" });
    toggle.focus();
    fireEvent.click(toggle);
    expect(screen.getByRole("table", { name: "日ごとの更新" })).not.toBeNull();
    expect(screen.getByRole("button", { name: "グラフで見る" })).toBe(toggle);
    expect(document.activeElement).toBe(toggle);
    fireEvent.click(toggle);
    expect(screen.queryByRole("table")).toBeNull();
    expect(document.querySelector("svg[aria-hidden='true']")).not.toBeNull();
    expect(screen.getByRole("button", { name: "表で見る" })).toBe(toggle);
  });
});
