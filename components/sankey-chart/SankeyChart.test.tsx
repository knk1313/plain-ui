import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { installPopoverPolyfill, isPopoverOpen } from "../../test/popover.js";
import { SankeyChart, type SankeyChartProps } from "./SankeyChart.js";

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

const props: SankeyChartProps = {
  label: "申し込みまでの経路",
  description: "検索から来た人が最も多くなっています。",
  links: [
    { source: "検索", target: "料金", value: 60 },
    { source: "広告", target: "料金", value: 40 },
    { source: "料金", target: "申し込み", value: 30 },
    { source: "料金", target: "離脱", value: 70 },
  ],
  unit: "人",
  valueLabel: "人数",
  height: 200,
};

describe("SankeyChart", () => {
  it("図に、名前と要点の説明を結び、図は読み上げから外す", () => {
    render(<SankeyChart {...props} />);
    const figure = screen.getByRole("figure", { name: "申し込みまでの経路" });
    expect(document.getElementById(figure.getAttribute("aria-describedby") ?? "")?.textContent).toBe("検索から来た人が最も多くなっています。");
    expect(document.querySelector("svg[width]")?.getAttribute("aria-hidden")).toBe("true");
  });

  it("項目を段に分け、段の中の順に系列の色で塗り、名前と量を書く", () => {
    render(<SankeyChart {...props} />);
    const nodes = [...document.querySelectorAll<SVGRectElement>("svg[width] rect[class^='fill-chart-']")];
    expect(nodes.map(rect => rect.getAttribute("class"))).toEqual(["fill-chart-1", "fill-chart-1", "fill-chart-2", "fill-chart-1", "fill-chart-2"]);
    // 段ごとに、同じ横の位置にそろえる。検索と広告、申し込みと離脱が同じ段
    const x = nodes.map(rect => Number(rect.getAttribute("x")));
    expect(x[0]).toBe(x[2]);
    expect(x[3]).toBe(x[4]);
    expect(x[1]).toBeGreaterThan(x[0] ?? 0);
    expect(x[3]).toBeGreaterThan(x[1] ?? 0);
    const texts = [...document.querySelectorAll("svg text")].map(text => text.textContent);
    expect(texts).toContain("検索60人");
    expect(texts).toContain("料金100人");
  });

  it("流れの帯を、元の項目の色で薄く塗り、縁を元の色の線で描く", () => {
    render(<SankeyChart {...props} />);
    const bands = [...document.querySelectorAll<SVGPathElement>("svg[width] path[fill-opacity]")];
    expect(bands).toHaveLength(4);
    expect(bands.map(path => path.getAttribute("class"))).toEqual([
      "fill-chart-1 stroke-chart-1",
      "fill-chart-2 stroke-chart-2",
      "fill-chart-1 stroke-chart-1",
      "fill-chart-1 stroke-chart-1",
    ]);
  });

  it("値の表に、元、先、量、元に対する割合を出す", () => {
    render(<SankeyChart {...props} />);
    fireEvent.click(screen.getByRole("button", { name: "表で見る" }));
    const { headers, rows } = tableRows("申し込みまでの経路");
    expect(headers).toEqual(["元", "先", "人数", "元に対する割合"]);
    expect(rows).toEqual([
      ["検索", "料金", "60人", "100%"],
      ["広告", "料金", "40人", "100%"],
      ["料金", "申し込み", "30人", "30%"],
      ["料金", "離脱", "70人", "70%"],
    ]);
  });

  it("マウスを乗せた項目の名前と量をツールチップに出し、Esc キーで消す", () => {
    render(<SankeyChart {...props} />);
    const node = document.querySelectorAll<SVGRectElement>("svg[width] rect[class^='fill-chart-']")[1]!;
    hover(Number(node.getAttribute("x")) + 6, 100);
    expect(isPopoverOpen(tooltip())).toBe(true);
    expect(tooltip()?.textContent).toContain("料金");
    expect(tooltip()?.textContent).toContain("人数100人");
    act(() => {
      fireEvent.keyDown(document, { key: "Escape" });
    });
    expect(isPopoverOpen(tooltip())).toBe(false);
  });

  it("値が1つもないときは、図と切り替えの代わりに文を出す", () => {
    render(<SankeyChart {...props} links={[]} emptyMessage="まだ訪問の記録がありません。" />);
    expect(screen.getByText("まだ訪問の記録がありません。")).not.toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("元へ戻る流れだけを描かず、ほかの流れは描き、開発時に知らせる", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<SankeyChart {...props} links={[...props.links, { source: "離脱", target: "料金", value: 5 }]} />);
    expect(warn).toHaveBeenCalledTimes(1);
    // 戻る流れの先の流れ（検索・広告 → 料金 → 申し込み・離脱）は、そのまま描く
    expect(document.querySelectorAll("svg[width] path[fill-opacity]")).toHaveLength(4);
    const texts = [...document.querySelectorAll("svg text")].map(text => text.textContent);
    expect(texts.sort()).toEqual(["検索60人", "広告40人", "料金100人", "申し込み30人", "離脱70人"].sort());
  });

  it("描かなかった戻る流れも値の表に載せ、図に描いていないことを表の下に書く", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<SankeyChart {...props} links={[...props.links, { source: "離脱", target: "料金", value: 5 }]} />);
    fireEvent.click(screen.getByRole("button", { name: "表で見る" }));
    const { rows } = tableRows("申し込みまでの経路");
    expect(rows[4]).toEqual(["離脱", "料金", "5人", "7.1%"]);
    expect(screen.getByText("元の項目へ戻る流れ（離脱から料金）は、図に描いていません。")).not.toBeNull();
  });

  it("同じ項目への流れも描かず、開発時に知らせる", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<SankeyChart {...props} links={[...props.links, { source: "料金", target: "料金", value: 10 }]} />);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(document.querySelectorAll("svg[width] path[fill-opacity]")).toHaveLength(4);
    fireEvent.click(screen.getByRole("button", { name: "表で見る" }));
    expect(screen.getByText("元の項目へ戻る流れ（料金から料金）は、図に描いていません。")).not.toBeNull();
  });

  it("戻る流れがないときは、表の下に何も書かない", () => {
    render(<SankeyChart {...props} />);
    fireEvent.click(screen.getByRole("button", { name: "表で見る" }));
    expect(screen.queryByText(/図に描いていません/)).toBeNull();
  });

  it("1つの段に6つ以上の項目があるときは、開発時に知らせる", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<SankeyChart {...props} links={["a", "b", "c", "d", "e", "f"].map(name => ({ source: name, target: "合計", value: 1 }))} />);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("「表で見る」と「グラフで見る」は同じボタンで、押すたびに名前を替え、フォーカスを残して図と表を切り替える", () => {
    render(<SankeyChart {...props} />);
    const toggle = screen.getByRole("button", { name: "表で見る" });
    toggle.focus();
    fireEvent.click(toggle);
    expect(screen.getByRole("table", { name: "申し込みまでの経路" })).not.toBeNull();
    expect(screen.getByRole("button", { name: "グラフで見る" })).toBe(toggle);
    expect(document.activeElement).toBe(toggle);
    fireEvent.click(toggle);
    expect(screen.queryByRole("table")).toBeNull();
    expect(document.querySelector("svg[aria-hidden='true']")).not.toBeNull();
    expect(screen.getByRole("button", { name: "表で見る" })).toBe(toggle);
  });
});
