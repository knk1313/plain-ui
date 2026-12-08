import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { installPopoverPolyfill, isPopoverOpen } from "../../test/popover.js";
import { AreaChart, type AreaChartProps } from "./AreaChart.js";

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

const props: AreaChartProps = {
  label: "種類ごとの容量",
  description: "合計は増え続けています。",
  labels: ["4月", "5月", "6月", "7月"],
  series: [
    { name: "文書", values: [400, 450, 500, 550] },
    { name: "画像", values: [200, null, 300, 600] },
  ],
  unit: "GB",
  categoryLabel: "月",
};

function tooltip() {
  return document.querySelector<HTMLElement>("[popover]");
}

// 値の軸の目盛りの値（svg の text のうち、数字だけのもの）
function ticks(): string[] {
  return Array.from(document.querySelectorAll("svg[width] text"))
    .map(t => t.textContent ?? "")
    .filter(t => /^[\d,.-]+$/.test(t));
}

describe("AreaChart", () => {
  it("図に、名前と要点の説明を結ぶ", () => {
    render(<AreaChart {...props} />);
    const figure = screen.getByRole("figure", { name: "種類ごとの容量" });
    const description = document.getElementById(figure.getAttribute("aria-describedby") ?? "");
    expect(description?.textContent).toBe("合計は増え続けています。");
  });

  it("系列ごとに薄い面と線を描き、線の種類を変え、値のない項目で面と線を切る", () => {
    render(<AreaChart {...props} />);
    const area = document.querySelector("svg[width] path.fill-chart-2");
    expect(area?.getAttribute("fill-opacity")).toBe("0.2");
    // 5月の値がないので、4月だけの面と、6月から7月の面に分かれる
    expect(area?.getAttribute("d")?.match(/M/g)).toHaveLength(2);
    const line = document.querySelector("svg[width] path.stroke-chart-2");
    expect(line?.getAttribute("stroke-dasharray")).toBe("6 4");
    expect(line?.getAttribute("fill")).toBe("none");
  });

  it("積み上げないときは、値の軸を0から系列の最大までにする", () => {
    render(<AreaChart {...props} />);
    const values = ticks();
    expect(values[0]).toBe("0");
    expect(values.at(-1)).toBe("600");
  });

  it("積み上げると、値の軸を合計まで伸ばし、2つ目の系列の面を1つ目の上に重ねる", () => {
    render(<AreaChart {...props} stacked />);
    // 7月の合計は 550 + 600 = 1,150。積み上げないときの最大（600）より上まで伸ばす
    expect(Number(ticks().at(-1)?.replace(/,/g, ""))).toBeGreaterThanOrEqual(1150);
    // 7月：文書 550 の上に、画像 600 を積み上げる。画像の面の下の縁は、文書の線と同じ高さになる
    const docLine = document.querySelector("svg[width] path.stroke-chart-1")?.getAttribute("d") ?? "";
    const imageArea = document.querySelector("svg[width] path.fill-chart-2")?.getAttribute("d") ?? "";
    const lastDocPoint = docLine.split("L").at(-1);
    expect(imageArea).toContain(`L${lastDocPoint}`);
  });

  it("値の表には、積み上げても系列ごとの値を出す", () => {
    render(<AreaChart {...props} stacked />);
    fireEvent.click(screen.getByRole("button", { name: "表で見る" }));
    const table = screen.getByRole("table", { name: "種類ごとの容量" });
    expect(within(table).getAllByRole("columnheader").map(cell => cell.textContent)).toEqual(["月", "文書", "画像"]);
    expect(within(table).getByText("600 GB")).not.toBeNull();
    expect(within(table).getByText("値なし")).not.toBeNull();
  });

  it("値がすべて null のときは、図の代わりに文を出す", () => {
    render(<AreaChart {...props} series={[{ name: "文書", values: [null, null, null, null] }]} emptyMessage="まだドキュメントがありません。" />);
    expect(screen.getByText("まだドキュメントがありません。")).not.toBeNull();
    expect(screen.queryByRole("button", { name: "表で見る" })).toBeNull();
  });

  it("マウスを乗せた項目の値を、積み上げた和ではなく系列ごとの値でツールチップに出す", () => {
    render(<AreaChart {...props} stacked />);
    const target = document.querySelector<SVGRectElement>('svg rect[fill="transparent"]')!;
    act(() => {
      fireEvent.pointerMove(target, { clientX: 580, clientY: 100, pointerType: "mouse" });
    });
    expect(isPopoverOpen(tooltip())).toBe(true);
    expect(tooltip()?.textContent).toContain("7月");
    expect(tooltip()?.textContent).toContain("文書550 GB");
    expect(tooltip()?.textContent).toContain("画像600 GB");
    act(() => {
      fireEvent.pointerLeave(target, { pointerType: "mouse" });
    });
    expect(isPopoverOpen(tooltip())).toBe(false);
  });

  it("積み上げる系列に負の値があるときは、開発時に知らせる", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<AreaChart {...props} series={[{ name: "差", values: [10, -5, 3, 4] }]} stacked />);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain("CHART-011");
  });

  it("emphasis で選んだ系列だけ通常の面と線で描き、ほかは実線のグレーにする", () => {
    render(<AreaChart {...props} emphasis="画像" />);
    expect(document.querySelector("svg[width] path.fill-chart-2")).not.toBeNull();
    expect(document.querySelector("svg[width] path.stroke-chart-2")).not.toBeNull();
    expect(document.querySelector("svg[width] path.fill-muted-foreground")).not.toBeNull();
    const mutedLine = document.querySelector("svg[width] path.stroke-muted-foreground");
    expect(mutedLine).not.toBeNull();
    expect(mutedLine?.getAttribute("stroke-dasharray")).toBeNull();
  });
});
