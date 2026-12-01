import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { installPopoverPolyfill, isPopoverOpen } from "../../test/popover.js";
import { axisAngle, layoutRadar, nearestAxis, radarPath } from "./geometry.js";
import { RadarChart, type RadarChartProps } from "./RadarChart.js";

installPopoverPolyfill();

// jsdom は大きさを測らないので、置いた場所の幅を600pxにする
const clientWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientWidth");
beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get: () => 600 });
});
afterAll(() => {
  if (clientWidth) Object.defineProperty(HTMLElement.prototype, "clientWidth", clientWidth);
});

const props: RadarChartProps = {
  label: "評価の項目ごとの点数",
  description: "検索の正確さがいちばん低くなっています。",
  labels: ["操作", "速さ", "検索", "共有"],
  series: [
    { name: "前期", values: [4, 3, 2, 3] },
    { name: "今期", values: [5, null, 3, 4] },
  ],
  unit: "点",
  categoryLabel: "評価の項目",
};

function tooltip() {
  return document.querySelector<HTMLElement>("[popover]");
}

describe("RadarChart", () => {
  it("図に、名前と要点の説明を結ぶ", () => {
    render(<RadarChart {...props} />);
    const figure = screen.getByRole("figure", { name: "評価の項目ごとの点数" });
    const description = document.getElementById(figure.getAttribute("aria-describedby") ?? "");
    expect(description?.textContent).toBe("検索の正確さがいちばん低くなっています。");
  });

  it("系列ごとに線の種類を変え、多角形を塗らない", () => {
    render(<RadarChart {...props} />);
    const [first, second] = document.querySelectorAll("svg[width] path.stroke-chart-1, svg[width] path.stroke-chart-2");
    expect(first.getAttribute("stroke-dasharray")).toBeNull();
    expect(second.getAttribute("stroke-dasharray")).toBe("6 4");
    expect(first.getAttribute("fill")).toBe("none");
    expect(first.getAttribute("d")).toMatch(/Z$/);
  });

  it("値の表に切り替えると、単位を付けた値を出す", () => {
    render(<RadarChart {...props} />);
    fireEvent.click(screen.getByRole("button", { name: "表で見る" }));
    const table = screen.getByRole("table", { name: "評価の項目ごとの点数" });
    expect(within(table).getByText("評価の項目")).not.toBeNull();
    expect(within(table).getAllByText("4点").length).toBeGreaterThan(0);
    expect(within(table).getByText("値なし")).not.toBeNull();
  });

  it("値がすべて null のときは、図の代わりに文を出す", () => {
    render(<RadarChart {...props} series={[{ name: "前期", values: [null, null, null, null] }]} emptyMessage="条件に一致する評価がありません。" />);
    expect(screen.getByText("条件に一致する評価がありません。")).not.toBeNull();
    expect(screen.queryByRole("button", { name: "表で見る" })).toBeNull();
  });

  it("マウスを乗せた軸の項目の値をツールチップに出し、離すと消す", () => {
    render(<RadarChart {...props} />);
    const target = document.querySelector<SVGCircleElement>('svg circle[fill="transparent"]')!;
    // jsdom の svg は左上が(0, 0)。中心（300, 126）から右へ動かすと、2つ目の軸（速さ）になる
    act(() => {
      fireEvent.pointerMove(target, { clientX: 380, clientY: 126, pointerType: "mouse" });
    });
    expect(isPopoverOpen(tooltip())).toBe(true);
    expect(tooltip()?.textContent).toContain("速さ");
    expect(tooltip()?.textContent).toContain("今期値なし");
    act(() => {
      fireEvent.pointerLeave(target, { pointerType: "mouse" });
    });
    expect(isPopoverOpen(tooltip())).toBe(false);
  });

  it("項目が3つより少ないときは、開発時に知らせる", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<RadarChart {...props} labels={["操作", "速さ"]} series={[{ name: "前期", values: [4, 3] }]} />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("項目は3つ以上にする"));
    warn.mockRestore();
  });
});

describe("レーダーチャートの形", () => {
  it("1つ目の軸を真上に置き、時計回りに並べる", () => {
    expect(axisAngle(0, 4)).toBeCloseTo(-Math.PI / 2);
    expect(axisAngle(1, 4)).toBeCloseTo(0);
  });

  it("中心から見た向きで、いちばん近い軸を選ぶ", () => {
    const area = { cx: 100, cy: 100, radius: 50 };
    expect(nearestAxis(100, 40, area, 4)).toBe(0);
    expect(nearestAxis(160, 100, area, 4)).toBe(1);
    expect(nearestAxis(100, 160, area, 4)).toBe(2);
    expect(nearestAxis(40, 100, area, 4)).toBe(3);
    expect(nearestAxis(95, 40, area, 4)).toBe(0);
  });

  it("狭い幅でも、半径を幅の1/4より小さくしない", () => {
    const labels = ["最初のドキュメントを共有する", "速さ", "検索"];
    expect(layoutRadar(labels, 288, 240).radius).toBeGreaterThanOrEqual(72);
    // 高さ240では、上に目盛りの値と名前（32px）、下に名前（20px）をあけた残りの半分
    expect(layoutRadar(labels, 800, 240)).toEqual({ cx: 400, cy: 126, radius: 94 });
  });

  it("値のない項目で線を切り、ほかはひと回りつなぐ", () => {
    const point = (i: number) => ({ x: i, y: 0 });
    expect(radarPath([1, 1, 1], point)).toBe("M0 0L1 0L2 0Z");
    // 2つ目（i=1）が値なし：3つ目から描き始め、4つ目、1つ目へつなぐ
    expect(radarPath([1, null, 1, 1], point)).toBe("M2 0L3 0L0 0");
  });
});
