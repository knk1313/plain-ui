import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { installPopoverPolyfill, isPopoverOpen } from "../../test/popover.js";
import { LineChart, type LineChartProps } from "./LineChart.js";

installPopoverPolyfill();

// jsdom は大きさを測らないので、置いた場所の幅を600pxにする
const clientWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientWidth");
beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get: () => 600 });
});
afterAll(() => {
  if (clientWidth) Object.defineProperty(HTMLElement.prototype, "clientWidth", clientWidth);
});

const props: LineChartProps = {
  label: "月ごとの容量",
  description: "画像の容量が増え続けています。",
  labels: ["4月", "5月", "6月", "7月"],
  series: [
    { name: "文書", values: [420, 450, 470, 500] },
    { name: "動画", values: [120, null, 180, 200] },
  ],
  unit: "GB",
  categoryLabel: "月",
};

function tooltip() {
  return document.querySelector<HTMLElement>("[popover]");
}

describe("LineChart", () => {
  it("図に、名前と要点の説明を結ぶ", () => {
    render(<LineChart {...props} />);
    const figure = screen.getByRole("figure", { name: "月ごとの容量" });
    const description = document.getElementById(figure.getAttribute("aria-describedby") ?? "");
    expect(description?.textContent).toBe("画像の容量が増え続けています。");
  });

  it("系列ごとに線の種類を変え、値のない項目で線を切る", () => {
    render(<LineChart {...props} />);
    const [first, second] = document.querySelectorAll("svg[width] path.stroke-chart-1, svg[width] path.stroke-chart-2");
    expect(first.getAttribute("stroke-dasharray")).toBeNull();
    expect(second.getAttribute("stroke-dasharray")).toBe("6 4");
    // 5月の値がないので、4月の点だけの線と、6月から7月の線に分かれる
    expect(second.getAttribute("d")?.match(/M/g)).toHaveLength(2);
  });

  it("値の表に切り替えると、単位を付けた値を出す", () => {
    render(<LineChart {...props} />);
    fireEvent.click(screen.getByRole("button", { name: "表で見る" }));
    const table = screen.getByRole("table", { name: "月ごとの容量" });
    expect(within(table).getByText("420 GB")).not.toBeNull();
    expect(within(table).getByText("値なし")).not.toBeNull();
  });

  it("値がすべて null のときは、図の代わりに文を出す", () => {
    render(<LineChart {...props} series={[{ name: "文書", values: [null, null, null, null] }]} emptyMessage="条件に一致するデータがありません。" />);
    expect(screen.getByText("条件に一致するデータがありません。")).not.toBeNull();
    expect(screen.queryByRole("button", { name: "表で見る" })).toBeNull();
  });

  it("マウスを乗せた項目の値をツールチップに出し、離すと消す", () => {
    render(<LineChart {...props} />);
    const target = document.querySelector<SVGRectElement>('svg rect[fill="transparent"]')!;
    act(() => {
      fireEvent.pointerMove(target, { clientX: 580, clientY: 100, pointerType: "mouse" });
    });
    expect(isPopoverOpen(tooltip())).toBe(true);
    expect(tooltip()?.textContent).toContain("7月");
    expect(tooltip()?.textContent).toContain("動画200 GB");
    act(() => {
      fireEvent.pointerLeave(target, { pointerType: "mouse" });
    });
    expect(isPopoverOpen(tooltip())).toBe(false);
  });

  it("値の軸は0から始め、includeZero を false にしたときだけ、0より上から始めて省略の印を付ける", () => {
    const series = [{ name: "文書", values: [420, 450, 470, 500] }];
    const { unmount } = render(<LineChart {...props} series={series} />);
    expect(document.querySelector("svg[width] text")?.textContent).toBe("0");
    expect(document.querySelector("[data-axis-break]")).toBeNull();
    unmount();
    render(<LineChart {...props} series={series} includeZero={false} />);
    const ticks = Array.from(document.querySelectorAll("svg[width] text")).map(t => t.textContent);
    expect(ticks).not.toContain("0");
    expect(ticks[0]).toBe("420");
    expect(document.querySelector("[data-axis-break]")).not.toBeNull();
  });

  it("emphasis で選んだ系列だけ通常の線で描き、ほかは実線のグレーにする", () => {
    render(<LineChart {...props} emphasis="動画" />);
    expect(document.querySelector("svg[width] path.stroke-chart-2")).not.toBeNull();
    const muted = document.querySelector("svg[width] path.stroke-muted-foreground");
    expect(muted).not.toBeNull();
    expect(muted?.getAttribute("stroke-dasharray")).toBeNull();
    expect(document.querySelector("svg[width] path.stroke-chart-1")).toBeNull();
  });
});
