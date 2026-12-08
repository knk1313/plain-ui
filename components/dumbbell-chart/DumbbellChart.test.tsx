import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { installPopoverPolyfill, isPopoverOpen } from "../../test/popover.js";
import { DumbbellChart, type DumbbellChartProps } from "./DumbbellChart.js";

installPopoverPolyfill();

// jsdom は大きさを測らないので、置いた場所の幅を600pxにする
const clientWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientWidth");
beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get: () => 600 });
});
afterAll(() => {
  if (clientWidth) Object.defineProperty(HTMLElement.prototype, "clientWidth", clientWidth);
});

const props: DumbbellChartProps = {
  label: "施策ごとの満足度の変化",
  description: "施策Bは、ほかより大きく満足度が伸びました。",
  items: [
    { label: "施策A", start: 62, end: 70 },
    { label: "施策B", start: 48, end: 76 },
    { label: "施策C", start: 70, end: null },
  ],
  startLabel: "施策前",
  endLabel: "施策後",
  unit: "点",
  valueLabel: "満足度",
  categoryLabel: "施策",
};

function tooltip() {
  return document.querySelector<HTMLElement>("[popover]");
}

describe("DumbbellChart", () => {
  it("図に、名前と要点の説明を結ぶ", () => {
    render(<DumbbellChart {...props} />);
    const figure = screen.getByRole("figure", { name: "施策ごとの満足度の変化" });
    const description = document.getElementById(figure.getAttribute("aria-describedby") ?? "");
    expect(description?.textContent).toBe("施策Bは、ほかより大きく満足度が伸びました。");
  });

  it("項目ごとに、開始と終了の点を結ぶ線を引き、凡例を出す", () => {
    render(<DumbbellChart {...props} />);
    // 開始・終了のどちらもある項目（施策A、施策B）だけ線を引く（つなぐ線は太さ2、目盛りの線と区別する）
    expect(document.querySelectorAll('svg[width] line[stroke-width="2"].stroke-muted-foreground')).toHaveLength(2);
    const legend = screen.getByRole("list", { name: "凡例" });
    expect(within(legend).getAllByRole("listitem").map(item => item.textContent)).toEqual(["施策前", "施策後"]);
    expect(screen.getByText("満足度（点）")).not.toBeNull();
  });

  it("開始か終了のどちらかがない項目は、ある方の点だけを描く", () => {
    render(<DumbbellChart {...props} />);
    // 施策Cは終了がないので、開始（1つ目の系列、chart-1）の点だけ
    fireEvent.click(screen.getByRole("button", { name: "表で見る" }));
    const table = screen.getByRole("table", { name: "施策ごとの満足度の変化" });
    expect(within(table).getByRole("rowheader", { name: "施策C" })).not.toBeNull();
    expect(within(table).getByText("値なし")).not.toBeNull();
    // 変化量の列は、両方の値がある項目だけ、符号つきで出す
    expect(within(table).getByText("+8点")).not.toBeNull();
    expect(within(table).getByText("+28点")).not.toBeNull();
    expect(within(table).getByText("—")).not.toBeNull();
  });

  it("値が1つもないときは、図と切り替えの代わりに文を出す", () => {
    render(<DumbbellChart {...props} items={[]} emptyMessage="まだ施策がありません。" />);
    expect(screen.getByText("まだ施策がありません。")).not.toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    expect(document.querySelector("svg")).toBeNull();
  });

  it("マウスを乗せた項目の開始と終了の値をツールチップに出す", () => {
    render(<DumbbellChart {...props} />);
    const target = document.querySelector<SVGRectElement>('svg rect[fill="transparent"]')!;
    act(() => {
      // 縦に3項目分けた帯の、2番目（施策B）の中央
      fireEvent.pointerMove(target, { clientX: 300, clientY: 40, pointerType: "mouse" });
    });
    expect(isPopoverOpen(tooltip())).toBe(true);
    expect(tooltip()?.textContent).toContain("施策B");
    expect(tooltip()?.textContent).toContain("施策前48点");
    expect(tooltip()?.textContent).toContain("施策後76点");
    act(() => {
      fireEvent.keyDown(document, { key: "Escape" });
    });
    expect(isPopoverOpen(tooltip())).toBe(false);
  });
});
