import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { installPopoverPolyfill, isPopoverOpen } from "../../test/popover.js";
import { FunnelChart, type FunnelChartProps } from "./FunnelChart.js";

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

const props: FunnelChartProps = {
  label: "申し込みまでの流れ",
  description: "入力を始めた人のうち、確認の画面まで進んだのは約半分でした。",
  labels: ["料金のページを見た", "入力を始めた", "確認に進んだ", "申し込みを終えた"],
  values: [12000, 3000, 1000, 1000],
  unit: "人",
  valueLabel: "人数",
};

function tooltip() {
  return document.querySelector<HTMLElement>("[popover]");
}

describe("FunnelChart", () => {
  it("図に、名前と要点の説明を結ぶ", () => {
    render(<FunnelChart {...props} />);
    const figure = screen.getByRole("figure", { name: "申し込みまでの流れ" });
    const description = document.getElementById(figure.getAttribute("aria-describedby") ?? "");
    expect(description?.textContent).toBe("入力を始めた人のうち、確認の画面まで進んだのは約半分でした。");
  });

  it("段階ごとに、いちばん大きい数を幅いっぱいにした横の棒を描き、数と前の段階から進んだ割合を書く", () => {
    render(<FunnelChart {...props} />);
    const bars = [...document.querySelectorAll<SVGRectElement>("svg[width] rect.fill-chart-1")];
    expect(bars.map(bar => Number(bar.getAttribute("width")))).toEqual([600, 150, 50, 50]);
    const texts = [...document.querySelectorAll("svg text")].map(text => text.textContent);
    expect(texts).toContain("12,000人");
    expect(texts).toContain("前の段階の25%");
    expect(texts).toContain("前の段階の33.3%");
    expect(texts).toContain("前の段階の100%");
    // 系列は1つなので、凡例と値の軸の名前は出さない
    expect(screen.queryByRole("list", { name: "凡例" })).toBeNull();
    expect(screen.queryByText("人数（人）")).toBeNull();
  });

  it("図の高さを、段階の数で決める", () => {
    render(<FunnelChart {...props} />);
    // 段階（12 + 8 + 24）が4つと、段階どうしの間（16）が3つ
    expect(document.querySelector("svg[width]")?.getAttribute("height")).toBe(String(4 * 44 + 3 * 16));
  });

  it("図は読み上げから外し、値の表に切り替えられる", () => {
    render(<FunnelChart {...props} values={[12000, null, 1000, 0]} />);
    expect(document.querySelector("svg[aria-hidden='true']")).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "表で見る" }));
    const table = screen.getByRole("table", { name: "申し込みまでの流れ" });
    expect(within(table).getAllByRole("columnheader").map(cell => cell.textContent)).toEqual(["段階", "人数", "前の段階から進んだ割合"]);
    const rows = within(table).getAllByRole("row").slice(1).map(row => [...row.children].map(cell => cell.textContent));
    expect(rows).toEqual([
      ["料金のページを見た", "12,000人", "—"],
      ["入力を始めた", "値なし", "値なし"],
      ["確認に進んだ", "1,000人", "値なし"],
      ["申し込みを終えた", "0人", "0%"],
    ]);
    fireEvent.click(screen.getByRole("button", { name: "グラフで見る" }));
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("値が1つもないときは、図と切り替えの代わりに文を出す", () => {
    render(<FunnelChart {...props} labels={[]} values={[]} emptyMessage="まだ申し込みがありません。" />);
    expect(screen.getByText("まだ申し込みがありません。")).not.toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    expect(document.querySelector("svg")).toBeNull();
  });

  it("マウスを乗せた段階の名前の全文、数、割合をツールチップに出し、Esc キーで消す", () => {
    render(<FunnelChart {...props} />);
    const target = document.querySelector<SVGRectElement>('svg rect[fill="transparent"]')!;
    // 高さ224pxを4つに分けた帯のうち、2つ目（56〜112px）
    act(() => {
      fireEvent.pointerMove(target, { clientX: 300, clientY: 80, pointerType: "mouse" });
    });
    expect(isPopoverOpen(tooltip())).toBe(true);
    expect(tooltip()?.textContent).toContain("入力を始めた");
    expect(tooltip()?.textContent).toContain("人数3,000人");
    expect(tooltip()?.textContent).toContain("前の段階から進んだ割合25%");
    act(() => {
      fireEvent.keyDown(document, { key: "Escape" });
    });
    expect(isPopoverOpen(tooltip())).toBe(false);
  });

  it("値の数が段階の数と合わないときは、開発時に知らせる", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<FunnelChart {...props} values={[12000, 3000]} />);
    expect(warn).toHaveBeenCalledTimes(1);
  });
});
