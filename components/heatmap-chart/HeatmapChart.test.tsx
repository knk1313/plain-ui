import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { installPopoverPolyfill, isPopoverOpen } from "../../test/popover.js";
import { HeatmapChart, type HeatmapChartProps } from "./HeatmapChart.js";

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

const props: HeatmapChartProps = {
  label: "曜日と時間帯ごとの問い合わせ",
  description: "平日の午前に問い合わせが集まっています。",
  labels: ["午前", "午後", "夜"],
  series: [
    { name: "平日", values: [243, 1120, 0] },
    { name: "週末", values: [50, null, 12] },
  ],
  unit: "件",
  valueLabel: "問い合わせの数",
  seriesLabel: "曜日",
};

function tooltip() {
  return document.querySelector<HTMLElement>("[popover]");
}

// 図の svg の中で、指定した段の面で塗ったセル
function cells(step: number) {
  return document.querySelectorAll(`svg[width] rect.fill-heatmap-${step}`);
}

describe("HeatmapChart", () => {
  it("図に、名前と要点の説明を結ぶ", () => {
    render(<HeatmapChart {...props} />);
    const figure = screen.getByRole("figure", { name: "曜日と時間帯ごとの問い合わせ" });
    const description = document.getElementById(figure.getAttribute("aria-describedby") ?? "");
    expect(description?.textContent).toBe("平日の午前に問い合わせが集まっています。");
  });

  it("値の大きさで段を選んでセルを塗り、値なしのセルは塗らない", () => {
    render(<HeatmapChart {...props} />);
    // 最大 1,120 を5段に分けると1段は250。0、12、50、243 は1段目、1,120 は5段目
    expect(cells(1)).toHaveLength(4);
    expect(cells(5)).toHaveLength(1);
    expect(document.querySelectorAll('svg[width] rect[fill="none"].stroke-muted-foreground')).toHaveLength(1);
  });

  it("セルに値を書き、段ごとの値の色を使う", () => {
    render(<HeatmapChart {...props} />);
    const big = Array.from(document.querySelectorAll("svg[width] text")).find(t => t.textContent === "1,120");
    expect(big?.getAttribute("class")).toContain("fill-heatmap-5-foreground");
    const zero = Array.from(document.querySelectorAll("svg[width] text")).find(t => t.textContent === "0");
    expect(zero?.getAttribute("class")).toContain("fill-heatmap-1-foreground");
  });

  it("凡例に段と値の範囲を出し、値のないセルがあれば「値なし」を足す", () => {
    render(<HeatmapChart {...props} />);
    const legend = screen.getByRole("list", { name: "凡例" });
    expect(within(legend).getAllByRole("listitem").map(item => item.textContent)).toEqual([
      "0〜250",
      "250〜500",
      "500〜750",
      "750〜1,000",
      "1,000〜1,250",
      "値なし",
    ]);
    expect(screen.getByText("問い合わせの数（件）")).not.toBeNull();
  });

  it("integer を指定すると、段の幅を整数にし、最大値が5未満なら段の数を減らす", () => {
    render(<HeatmapChart {...props} integer series={[{ name: "平日", values: [0, 1, 2] }]} />);
    // 最大2、整数指定なので幅は1、段は0・1・2の3段
    expect(cells(1)).toHaveLength(1);
    expect(cells(2)).toHaveLength(1);
    expect(cells(3)).toHaveLength(1);
    const legend = screen.getByRole("list", { name: "凡例" });
    expect(within(legend).getAllByRole("listitem").map(item => item.textContent)).toEqual(["0", "1", "2"]);
  });

  it("integer を省いたときは、値がすべて整数でも、いつもどおりの5段のまま変わらない", () => {
    render(<HeatmapChart {...props} />);
    expect(cells(1)).toHaveLength(4);
    expect(cells(5)).toHaveLength(1);
  });

  it("tableRowLimit を指定すると、値の表に新しい行だけを残し、省いた数を書く", () => {
    render(
      <HeatmapChart
        {...props}
        series={[
          { name: "月曜日", values: [1, 2, 3] },
          { name: "火曜日", values: [4, 5, 6] },
          { name: "水曜日", values: [7, 8, 9] },
        ]}
        tableRowLimit={2}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "表で見る" }));
    const table = screen.getByRole("table", { name: "曜日と時間帯ごとの問い合わせ" });
    expect(within(table).queryByRole("rowheader", { name: "月曜日" })).toBeNull();
    expect(within(table).getByRole("rowheader", { name: "火曜日" })).not.toBeNull();
    expect(within(table).getByRole("rowheader", { name: "水曜日" })).not.toBeNull();
    expect(screen.getByText("直近2件を表示")).not.toBeNull();
  });

  it("小数の値も、段の境目の値を上の段に入れる", () => {
    render(<HeatmapChart {...props} unit="%" series={[{ name: "平日", values: [0.3, 0.5, 0.1] }]} />);
    // 最大 0.5 を5段に分けると1段は0.1。0.1 は2段目、0.3 は4段目、0.5 は5段目
    expect(cells(2)).toHaveLength(1);
    expect(cells(4)).toHaveLength(1);
    expect(cells(5)).toHaveLength(1);
    const legend = screen.getByRole("list", { name: "凡例" });
    expect(within(legend).queryByText("値なし")).toBeNull();
  });

  it("値がセルに収まらないときは、どのセルにも書かない", () => {
    const labels = Array.from({ length: 60 }, (_, i) => `${i}分`);
    render(<HeatmapChart {...props} labels={labels} series={[{ name: "平日", values: labels.map((_, i) => i * 100) }]} />);
    expect(Array.from(document.querySelectorAll("svg[width] text")).some(t => t.textContent === "5,900")).toBe(false);
  });

  it("図は読み上げから外し、値の表に、図と同じ向きの行と列で切り替えられる", () => {
    render(<HeatmapChart {...props} />);
    expect(document.querySelector("svg[aria-hidden='true']")).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "表で見る" }));
    const table = screen.getByRole("table", { name: "曜日と時間帯ごとの問い合わせ" });
    expect(within(table).getAllByRole("columnheader").map(cell => cell.textContent)).toEqual(["曜日", "午前", "午後", "夜"]);
    const weekend = within(table).getByRole("rowheader", { name: "週末" }).closest("tr")!;
    expect(within(weekend).getAllByRole("cell").map(cell => cell.textContent)).toEqual(["50件", "値なし", "12件"]);
    fireEvent.click(screen.getByRole("button", { name: "グラフで見る" }));
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("値が1つもないときは、図と切り替えの代わりに文を出す", () => {
    render(<HeatmapChart {...props} series={[{ name: "平日", values: [null, null, null] }]} emptyMessage="まだ問い合わせがありません。" />);
    expect(screen.getByText("まだ問い合わせがありません。")).not.toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    expect(document.querySelector("svg")).toBeNull();
  });

  it("マウスを乗せたセルの値をツールチップに出し、Esc キーで消す", () => {
    render(<HeatmapChart {...props} />);
    const target = document.querySelector<SVGRectElement>('svg rect[fill="transparent"]')!;
    // jsdom の svg は左上が (0, 0)。右端に近く、下の方の位置は、2行目（週末）の3列目（夜）
    act(() => {
      fireEvent.pointerMove(target, { clientX: 580, clientY: 200, pointerType: "mouse" });
    });
    expect(isPopoverOpen(tooltip())).toBe(true);
    expect(tooltip()?.textContent).toContain("夜");
    expect(tooltip()?.textContent).toContain("週末12件");
    expect(document.querySelector("svg[width] rect.stroke-foreground")).not.toBeNull();
    act(() => {
      fireEvent.keyDown(document, { key: "Escape" });
    });
    expect(isPopoverOpen(tooltip())).toBe(false);
  });

  it("値のないセルでは、ツールチップに「値なし」と書く", () => {
    render(<HeatmapChart {...props} />);
    const target = document.querySelector<SVGRectElement>('svg rect[fill="transparent"]')!;
    act(() => {
      fireEvent.pointerMove(target, { clientX: 300, clientY: 200, pointerType: "mouse" });
    });
    expect(tooltip()?.textContent).toContain("週末値なし");
  });

  it("タッチではツールチップを出さない", () => {
    render(<HeatmapChart {...props} />);
    const target = document.querySelector<SVGRectElement>('svg rect[fill="transparent"]')!;
    act(() => {
      fireEvent.pointerMove(target, { clientX: 580, clientY: 200, pointerType: "touch" });
    });
    expect(isPopoverOpen(tooltip())).toBe(false);
  });

  it("行が6つ以上でも知らせず、負の値があるときは開発時に知らせる", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const series = Array.from({ length: 7 }, (_, i) => ({ name: `行${i + 1}`, values: [1, 2, 3] }));
    const { unmount } = render(<HeatmapChart {...props} series={series} />);
    expect(warn).not.toHaveBeenCalled();
    unmount();
    render(<HeatmapChart {...props} series={[{ name: "増減", values: [-10, 5, 3] }]} />);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain("CHART-021");
  });
});
