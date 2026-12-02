import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { installPopoverPolyfill, isPopoverOpen } from "../../test/popover.js";
import { RadialChart, type RadialChartProps } from "./RadialChart.js";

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

const props: RadialChartProps = {
  label: "今日の活動",
  description: "立った時間は目標に届きました。",
  items: [
    { name: "消費カロリー", value: 300, max: 600, unit: "kcal" },
    { name: "運動の時間", value: 45, max: 30, unit: "分" },
    { name: "立った時間", value: null, max: 12, unit: "時間" },
  ],
  valueLabel: "今日の値",
};

const arcs = () => [...document.querySelectorAll<SVGPathElement>("svg[width] path")].filter(path => /stroke-chart-/.test(path.getAttribute("class") ?? ""));

describe("RadialChart", () => {
  it("図に、名前と要点の説明を結び、図は読み上げから外す", () => {
    render(<RadialChart {...props} />);
    const figure = screen.getByRole("figure", { name: "今日の活動" });
    expect(document.getElementById(figure.getAttribute("aria-describedby") ?? "")?.textContent).toBe("立った時間は目標に届きました。");
    expect(document.querySelector("svg[width]")?.getAttribute("aria-hidden")).toBe("true");
  });

  it("リングを外側から系列の色で塗り、目標を超えた値は1周で止め、値のないリングは塗らない", () => {
    render(<RadialChart {...props} />);
    const painted = arcs();
    expect(painted.map(path => path.getAttribute("class"))).toEqual(["stroke-chart-1", "stroke-chart-2"]);
    // 半分は、1つの弧（A が1つ）。1周は、半周の弧を2つつなぐ（A が2つ）
    expect(painted[0]?.getAttribute("d")?.match(/A/g)?.length).toBe(1);
    expect(painted[1]?.getAttribute("d")?.match(/A/g)?.length).toBe(2);
  });

  it("リングが2つ以上のときは、凡例に名前と数値を出す", () => {
    render(<RadialChart {...props} />);
    const legend = screen.getByRole("list", { name: "凡例" });
    expect(within(legend).getAllByRole("listitem").map(item => item.textContent)).toEqual(["消費カロリー300 kcal", "運動の時間45分", "立った時間値なし"]);
  });

  it("リングが1つのときは、凡例を出さず、真ん中に数値と目標を書く", () => {
    render(<RadialChart label="満足度" description="72点でした。" items={[{ name: "満足度", value: 72 }]} unit="点" maxLabel="満点" shape="half" />);
    expect(screen.queryByRole("list", { name: "凡例" })).toBeNull();
    const texts = [...document.querySelectorAll("svg text")].map(text => text.textContent);
    expect(texts).toEqual(["72点", "満点 100点"]);
  });

  it("値の表に、値、目標、目標に対する割合を出す", () => {
    render(<RadialChart {...props} />);
    fireEvent.click(screen.getByRole("button", { name: "表で見る" }));
    const { headers, rows } = tableRows("今日の活動");
    expect(headers).toEqual(["項目", "今日の値", "目標", "目標に対する割合"]);
    expect(rows).toEqual([
      ["消費カロリー", "300 kcal", "600 kcal", "50%"],
      ["運動の時間", "45分", "30分", "150%"],
      ["立った時間", "値なし", "12時間", "値なし"],
    ]);
  });

  it("リングが4つ以上のときは、3つまでを描き、値の表にはすべてのリングを出す", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<RadialChart {...props} items={[...props.items, { name: "歩いた距離", value: 4, max: 5, unit: "km" }]} />);
    expect(arcs()).toHaveLength(2);
    fireEvent.click(screen.getByRole("button", { name: "表で見る" }));
    const { rows } = tableRows("今日の活動");
    expect(rows).toHaveLength(4);
    expect(rows[3]).toEqual(["歩いた距離", "4 km", "5 km", "80%"]);
  });

  it("描く3つのリングに値がなくても、4つ目からに値があれば、値の表に切り替えられる", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const empty = [{ name: "a", value: null }, { name: "b", value: null }, { name: "c", value: null }];
    render(<RadialChart {...props} items={[...empty, { name: "d", value: 1 }]} />);
    expect(screen.getByRole("button", { name: "表で見る" })).not.toBeNull();
  });

  it("マウスを乗せたリングの名前と値をツールチップに出し、Esc キーで消す", () => {
    render(<RadialChart {...props} />);
    // 高さ240pxの円の中心は (300, 120)、半径は120。いちばん外のリングは中心から104〜120px
    hover(300, 8);
    expect(isPopoverOpen(tooltip())).toBe(true);
    expect(tooltip()?.textContent).toContain("消費カロリー");
    expect(tooltip()?.textContent).toContain("目標に対する割合50%");
    act(() => {
      fireEvent.keyDown(document, { key: "Escape" });
    });
    expect(isPopoverOpen(tooltip())).toBe(false);
  });

  it("値が1つもないときは、図と切り替えの代わりに文を出す", () => {
    render(<RadialChart {...props} items={[{ name: "a", value: null }]} emptyMessage="まだ記録がありません。" />);
    expect(screen.getByText("まだ記録がありません。")).not.toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("リングが4つ以上のときと、負の値のときは、開発時に知らせる", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<RadialChart {...props} items={[...props.items, { name: "d", value: -1 }]} />);
    expect(warn).toHaveBeenCalledTimes(2);
  });

  it("「表で見る」と「グラフで見る」は同じボタンで、押すたびに名前を替え、フォーカスを残して図と表を切り替える", () => {
    render(<RadialChart {...props} />);
    const toggle = screen.getByRole("button", { name: "表で見る" });
    toggle.focus();
    fireEvent.click(toggle);
    expect(screen.getByRole("table", { name: "今日の活動" })).not.toBeNull();
    expect(screen.getByRole("button", { name: "グラフで見る" })).toBe(toggle);
    expect(document.activeElement).toBe(toggle);
    fireEvent.click(toggle);
    expect(screen.queryByRole("table")).toBeNull();
    expect(document.querySelector("svg[aria-hidden='true']")).not.toBeNull();
    expect(screen.getByRole("button", { name: "表で見る" })).toBe(toggle);
  });

  it.each([
    ["full", "240"],
    ["half", "160"],
  ] as const)("shape=%s でも、名前の付いた図として見つかり、省いた高さを %spx にする", (shape, height) => {
    render(<RadialChart {...props} shape={shape} />);
    expect(screen.getByRole("figure", { name: "今日の活動" })).not.toBeNull();
    const svg = document.querySelector("svg[width]")!;
    expect(svg.getAttribute("aria-hidden")).toBe("true");
    expect(svg.getAttribute("height")).toBe(height);
    // 値のある2つのリングを、どちらの形でも描く
    expect(arcs().length).toBeGreaterThan(0);
  });
});
