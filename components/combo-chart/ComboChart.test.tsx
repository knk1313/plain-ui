import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { installPopoverPolyfill, isPopoverOpen } from "../../test/popover.js";
import { ComboChart, type ComboChartProps } from "./ComboChart.js";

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

const props: ComboChartProps = {
  label: "月ごとの問い合わせと解決率",
  description: "問い合わせが増えた6月も、解決率は80%を保っています。",
  labels: ["4月", "5月", "6月"],
  bars: [{ name: "問い合わせ", values: [120, 1186, 243] }],
  lines: [{ name: "解決率", values: [80, null, 83] }],
  unit: "件",
  lineUnit: "%",
  valueLabel: "問い合わせの数",
  categoryLabel: "月",
};

function tooltip() {
  return document.querySelector<HTMLElement>("[popover]");
}

// 右の値の軸の目盛りの値（描く領域の右に、左寄せで書く）
function rightTicks() {
  return Array.from(document.querySelectorAll("svg text[text-anchor='start']")).map(t => t.textContent);
}

describe("ComboChart", () => {
  it("図に、名前と要点の説明を結ぶ", () => {
    render(<ComboChart {...props} />);
    const figure = screen.getByRole("figure", { name: "月ごとの問い合わせと解決率" });
    const description = document.getElementById(figure.getAttribute("aria-describedby") ?? "");
    expect(description?.textContent).toBe("問い合わせが増えた6月も、解決率は80%を保っています。");
  });

  it("棒と折れ線を描き、凡例に系列を棒、折れ線の順で並べる", () => {
    render(<ComboChart {...props} />);
    expect(document.querySelectorAll("svg[width] rect.fill-chart-1")).toHaveLength(3);
    expect(document.querySelectorAll("svg[width] path.stroke-chart-2")).toHaveLength(1);
    const legend = screen.getByRole("list", { name: "凡例" });
    expect(within(legend).getAllByRole("listitem").map(item => item.textContent)).toEqual(["問い合わせ", "解決率"]);
  });

  it("単位が違うときは、右に値の軸を置き、左右の軸の名前に系列の名前と単位を書く", () => {
    render(<ComboChart {...props} />);
    expect(screen.getByText("問い合わせ（件）")).not.toBeNull();
    expect(screen.getByText("解決率（%）")).not.toBeNull();
    expect(screen.queryByText("問い合わせの数（件）")).toBeNull();
    expect(rightTicks()).toContain("100");
    // 左右の目盛りは同じ数にそろえる
    const leftTicks = document.querySelectorAll("svg text[text-anchor='end']");
    expect(rightTicks()).toHaveLength(leftTicks.length);
  });

  it("単位が同じときは、値の軸を左の1つだけにする", () => {
    render(<ComboChart {...props} lines={[{ name: "解決", values: [96, 900, 201] }]} lineUnit="件" />);
    expect(rightTicks()).toHaveLength(0);
    expect(screen.getByText("問い合わせの数（件）")).not.toBeNull();
  });

  it("lineUnit を省いたときは、棒と同じ単位として軸を1つにする", () => {
    render(<ComboChart {...props} lines={[{ name: "解決", values: [96, 900, 201] }]} lineUnit={undefined} />);
    expect(rightTicks()).toHaveLength(0);
  });

  it("値の表では、系列ごとの単位で値を書く", () => {
    render(<ComboChart {...props} />);
    expect(document.querySelector("svg[aria-hidden='true']")).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "表で見る" }));
    const table = screen.getByRole("table", { name: "月ごとの問い合わせと解決率" });
    expect(within(table).getAllByRole("columnheader").map(cell => cell.textContent)).toEqual(["月", "問い合わせ", "解決率"]);
    expect(within(table).getByText("1,186件")).not.toBeNull();
    expect(within(table).getByText("83%")).not.toBeNull();
    expect(within(table).getByText("値なし")).not.toBeNull();
  });

  it("値が1つもないときは、図と切り替えの代わりに文を出す", () => {
    render(
      <ComboChart
        {...props}
        labels={[]}
        bars={[{ name: "問い合わせ", values: [] }]}
        lines={[{ name: "解決率", values: [] }]}
        emptyMessage="まだ問い合わせがありません。"
      />,
    );
    expect(screen.getByText("まだ問い合わせがありません。")).not.toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    expect(document.querySelector("svg")).toBeNull();
  });

  it("マウスを乗せた項目の値を、系列ごとの単位でツールチップに出し、Esc キーで消す", () => {
    render(<ComboChart {...props} />);
    const target = document.querySelector<SVGRectElement>('svg rect[fill="transparent"]')!;
    act(() => {
      fireEvent.pointerMove(target, { clientX: 560, clientY: 100, pointerType: "mouse" });
    });
    expect(isPopoverOpen(tooltip())).toBe(true);
    expect(tooltip()?.textContent).toContain("6月");
    expect(tooltip()?.textContent).toContain("問い合わせ243件");
    expect(tooltip()?.textContent).toContain("解決率83%");
    act(() => {
      fireEvent.keyDown(document, { key: "Escape" });
    });
    expect(isPopoverOpen(tooltip())).toBe(false);
  });

  it("棒と折れ線を合わせて6つ以上のときは、開発時に知らせる", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const bars = Array.from({ length: 3 }, (_, i) => ({ name: `棒${i + 1}`, values: [1, 2, 3] }));
    const lines = Array.from({ length: 3 }, (_, i) => ({ name: `線${i + 1}`, values: [1, 2, 3] }));
    render(<ComboChart {...props} bars={bars} lines={lines} />);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain("CHART-008");
  });
});
