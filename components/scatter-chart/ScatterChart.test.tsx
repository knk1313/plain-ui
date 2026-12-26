import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { installPopoverPolyfill, isPopoverOpen } from "../../test/popover.js";
import { ScatterChart, type ScatterChartProps } from "./ScatterChart.js";

installPopoverPolyfill();

// jsdom は大きさを測らないので、置いた場所の幅を600pxにする
const clientWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientWidth");
beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get: () => 600 });
});
afterAll(() => {
  if (clientWidth) Object.defineProperty(HTMLElement.prototype, "clientWidth", clientWidth);
});

const props: ScatterChartProps = {
  label: "店舗ごとの売り場の広さと売上",
  description: "売り場が広い店ほど、売上が多い傾向があります。",
  series: [
    {
      name: "直営店",
      points: [
        { label: "本店", x: 1200, y: 3400 },
        { label: "駅前店", x: 450, y: 1900 },
      ],
    },
    {
      name: "加盟店",
      points: [
        { label: "港店", x: 700, y: 2100 },
        { label: "新店", x: 640, y: null },
      ],
    },
  ],
  xLabel: "売り場の広さ",
  xUnit: "m²",
  yLabel: "月の売上",
  yUnit: "万円",
  categoryLabel: "店舗",
};

function tooltip() {
  return document.querySelector<HTMLElement>("[popover]");
}

// 図の点（svg の直下の印）。マウスを受け取る透明な rect は除く
function markers() {
  return [...document.querySelectorAll<SVGElement>("svg[width] > :is(circle, rect, path)")].filter(el => el.getAttribute("fill") !== "transparent");
}

describe("ScatterChart", () => {
  it("図に、名前と要点の説明を結ぶ", () => {
    render(<ScatterChart {...props} />);
    const figure = screen.getByRole("figure", { name: "店舗ごとの売り場の広さと売上" });
    const description = document.getElementById(figure.getAttribute("aria-describedby") ?? "");
    expect(description?.textContent).toBe("売り場が広い店ほど、売上が多い傾向があります。");
  });

  it("2つの値の軸の名前を、単位を付けて出す", () => {
    render(<ScatterChart {...props} />);
    expect(screen.getByText("月の売上（万円）")).not.toBeNull();
    expect(screen.getByText("売り場の広さ（m²）")).not.toBeNull();
  });

  it("系列ごとに印の形を変え、中を半透明に塗り、値のない点は描かない", () => {
    render(<ScatterChart {...props} />);
    const points = markers();
    // 値のない「新店」を除いた3つ
    expect(points).toHaveLength(3);
    expect(points[0].tagName).toBe("circle");
    expect(points[2].tagName).toBe("rect");
    for (const point of points) expect(Number(point.getAttribute("fill-opacity"))).toBeLessThan(1);
    expect(points[2].getAttribute("class")).toContain("stroke-chart-2");
    // 点を線でつながない
    expect(document.querySelector("svg[width] path[fill='none']")).toBeNull();
  });

  it("値の表に切り替えると、点ごとに系列と2つの値を出す", () => {
    render(<ScatterChart {...props} />);
    fireEvent.click(screen.getByRole("button", { name: "表で見る" }));
    const table = screen.getByRole("table", { name: "店舗ごとの売り場の広さと売上" });
    expect(within(table).getAllByRole("columnheader").map(th => th.textContent)).toEqual(["店舗", "系列", "売り場の広さ", "月の売上"]);
    const row = within(table).getByRole("rowheader", { name: "本店" }).closest("tr")!;
    expect(row.textContent).toContain("直営店");
    expect(row.textContent).toContain("1,200 m²");
    expect(row.textContent).toContain("3,400万円");
    expect(within(table).getByText("値なし")).not.toBeNull();
  });

  it("系列が1つのときは、凡例と表の系列の列を出さない", () => {
    render(<ScatterChart {...props} series={[props.series[0]]} />);
    expect(screen.queryByRole("list", { name: "凡例" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "表で見る" }));
    expect(screen.queryByRole("columnheader", { name: "系列" })).toBeNull();
  });

  it("描ける点が1つもないときは、図の代わりに文を出す", () => {
    render(<ScatterChart {...props} series={[{ name: "直営店", points: [{ label: "新店", x: 640, y: null }] }]} emptyMessage="条件に一致する店舗がありません。" />);
    expect(screen.getByText("条件に一致する店舗がありません。")).not.toBeNull();
    expect(screen.queryByRole("button", { name: "表で見る" })).toBeNull();
  });

  it("マウスを点に近づけると、その点の値をツールチップに出し、離すと消す", () => {
    render(<ScatterChart {...props} />);
    const target = document.querySelector<SVGRectElement>('svg rect[fill="transparent"]')!;
    // jsdom の getBoundingClientRect は0を返すので、svg の座標と画面の座標は同じになる
    const port = markers()[2] as SVGRectElement;
    const x = Number(port.getAttribute("x")) + Number(port.getAttribute("width")) / 2;
    const y = Number(port.getAttribute("y")) + Number(port.getAttribute("height")) / 2;
    act(() => {
      fireEvent.pointerMove(target, { clientX: x + 3, clientY: y - 3, pointerType: "mouse" });
    });
    expect(isPopoverOpen(tooltip())).toBe(true);
    expect(tooltip()?.textContent).toContain("港店");
    expect(tooltip()?.textContent).toContain("加盟店");
    expect(tooltip()?.textContent).toContain("売り場の広さ700 m²");
    expect(tooltip()?.textContent).toContain("月の売上2,100万円");
    act(() => {
      fireEvent.pointerLeave(target, { pointerType: "mouse" });
    });
    expect(isPopoverOpen(tooltip())).toBe(false);
  });

  it("どの点からも離れた所では、ツールチップを出さない", () => {
    render(<ScatterChart {...props} />);
    const target = document.querySelector<SVGRectElement>('svg rect[fill="transparent"]')!;
    act(() => {
      fireEvent.pointerMove(target, { clientX: 590, clientY: 230, pointerType: "mouse" });
    });
    expect(isPopoverOpen(tooltip())).toBe(false);
  });

  it("タッチの画面では、点を押したらツールチップを出し、図の外を押したら消す", () => {
    render(<ScatterChart {...props} />);
    const target = document.querySelector<SVGRectElement>('svg rect[fill="transparent"]')!;
    const port = markers()[2] as SVGRectElement;
    const clientX = Number(port.getAttribute("x")) + Number(port.getAttribute("width")) / 2;
    const clientY = Number(port.getAttribute("y")) + Number(port.getAttribute("height")) / 2;
    // 指を離した後の pointerleave では消さない
    act(() => {
      fireEvent.pointerDown(target, { clientX, clientY, pointerType: "touch" });
      fireEvent.pointerUp(target, { clientX, clientY, pointerType: "touch" });
      fireEvent.pointerLeave(target, { pointerType: "touch" });
    });
    expect(isPopoverOpen(tooltip())).toBe(true);
    expect(tooltip()?.textContent).toContain("港店");
    // 図の中でも、どの点からも離れた所を押すと消す
    act(() => {
      fireEvent.pointerDown(target, { clientX: 590, clientY: 230, pointerType: "touch" });
      fireEvent.pointerUp(target, { clientX: 590, clientY: 230, pointerType: "touch" });
    });
    expect(isPopoverOpen(tooltip())).toBe(false);
    act(() => {
      fireEvent.pointerDown(target, { clientX, clientY, pointerType: "touch" });
      fireEvent.pointerUp(target, { clientX, clientY, pointerType: "touch" });
    });
    expect(isPopoverOpen(tooltip())).toBe(true);
    act(() => {
      fireEvent.pointerDown(document.body, { pointerType: "touch" });
    });
    expect(isPopoverOpen(tooltip())).toBe(false);
  });
});
