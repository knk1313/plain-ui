import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { installPopoverPolyfill, isPopoverOpen } from "../../test/popover.js";
import { StackedBar, type StackedBarProps } from "./StackedBar.js";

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

const props: StackedBarProps = {
  label: "使っている容量の内訳",
  description: "容量の半分を、動画が使っています。",
  items: [
    { name: "動画", value: 50 },
    { name: "画像", value: 30 },
    { name: "文書", value: null },
    { name: "その他", value: 20 },
  ],
  unit: "GB",
  valueLabel: "容量",
};

describe("StackedBar", () => {
  it("図に、名前と要点の説明を結び、図は読み上げから外す", () => {
    render(<StackedBar {...props} />);
    const figure = screen.getByRole("figure", { name: "使っている容量の内訳" });
    expect(document.getElementById(figure.getAttribute("aria-describedby") ?? "")?.textContent).toBe("容量の半分を、動画が使っています。");
    expect(document.querySelector("svg[width]")?.getAttribute("aria-hidden")).toBe("true");
  });

  it("値のある段階を、隙間（4px）を引いた幅の割合で、渡した順に左から並べる", () => {
    render(<StackedBar {...props} />);
    const segments = [...document.querySelectorAll<SVGRectElement>("svg[width] rect:not([fill='transparent']):not([fill='none'])")];
    // 600px から隙間2つ（8px）を引いた 592px を、50:30:20 で分ける。模様の段階は、線の半分（0.75px）だけ内側に描く
    expect(segments.map(rect => Number(rect.getAttribute("x")))).toEqual([0, 296 + 4 + 0.75, 296 + 4 + 177.6 + 4 + 0.75]);
    expect(Number(segments[0]?.getAttribute("width"))).toBeCloseTo(296);
    expect(segments[0]?.getAttribute("class")).toBe("fill-chart-1");
  });

  it("段階が1つでも、凡例に名前と全体に対する割合を出す", () => {
    render(<StackedBar {...props} items={[{ name: "動画", value: 10 }]} />);
    const legend = screen.getByRole("list", { name: "凡例" });
    expect(within(legend).getAllByRole("listitem").map(item => item.textContent)).toEqual(["動画100%"]);
  });

  it("値の表に、値と全体に対する割合を出し、値のない段階は「値なし」と書く", () => {
    render(<StackedBar {...props} />);
    fireEvent.click(screen.getByRole("button", { name: "表で見る" }));
    const { headers, rows } = tableRows("使っている容量の内訳");
    expect(headers).toEqual(["項目", "容量", "全体に対する割合"]);
    expect(rows).toEqual([
      ["動画", "50 GB", "50%"],
      ["画像", "30 GB", "30%"],
      ["文書", "値なし", "値なし"],
      ["その他", "20 GB", "20%"],
    ]);
  });

  it("すべての段階が0のときは、割合を「—」と書き、値のない段階は「値なし」のままにする", () => {
    const items = [
      { name: "対応済み", value: 0 },
      { name: "対応中", value: 0 },
      { name: "保留", value: null },
    ];
    render(<StackedBar {...props} items={items} unit="件" />);
    const legend = screen.getByRole("list", { name: "凡例" });
    expect(within(legend).getAllByRole("listitem").map(item => item.textContent)).toEqual(["対応済み—", "対応中—", "保留値なし"]);
    fireEvent.click(screen.getByRole("button", { name: "表で見る" }));
    expect(tableRows("使っている容量の内訳").rows).toEqual([
      ["対応済み", "0件", "—"],
      ["対応中", "0件", "—"],
      ["保留", "値なし", "値なし"],
    ]);
  });

  it("マウスを乗せた段階の名前、値、割合をツールチップに出し、Esc キーで消す", () => {
    render(<StackedBar {...props} />);
    hover(400, 12);
    expect(isPopoverOpen(tooltip())).toBe(true);
    expect(tooltip()?.textContent).toContain("画像");
    expect(tooltip()?.textContent).toContain("全体に対する割合30%");
    act(() => {
      fireEvent.keyDown(document, { key: "Escape" });
    });
    expect(isPopoverOpen(tooltip())).toBe(false);
  });

  it("値が1つもないときは、図と切り替えの代わりに文を出す", () => {
    render(<StackedBar {...props} items={[]} emptyMessage="まだファイルがありません。" />);
    expect(screen.getByText("まだファイルがありません。")).not.toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("値がないときの文の枠は、文が折り返しても収まるように、最小の高さだけを決める", () => {
    render(<StackedBar {...props} items={[]} emptyMessage="この期間に、対応した問い合わせはありません。" />);
    const box = screen.getByText("この期間に、対応した問い合わせはありません。").parentElement!;
    expect(box.style.minHeight).toBe("24px");
    expect(box.style.height).toBe("");
  });

  it("段階が6つ以上のときと、負の値のときは、開発時に知らせる", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<StackedBar {...props} items={[...props.items, { name: "e", value: 1 }, { name: "f", value: -1 }]} />);
    expect(warn).toHaveBeenCalledTimes(2);
  });

  it("「表で見る」と「グラフで見る」は同じボタンで、押すたびに名前を替え、フォーカスを残して図と表を切り替える", () => {
    render(<StackedBar {...props} />);
    const toggle = screen.getByRole("button", { name: "表で見る" });
    toggle.focus();
    fireEvent.click(toggle);
    expect(screen.getByRole("table", { name: "使っている容量の内訳" })).not.toBeNull();
    expect(screen.getByRole("button", { name: "グラフで見る" })).toBe(toggle);
    expect(document.activeElement).toBe(toggle);
    fireEvent.click(toggle);
    expect(screen.queryByRole("table")).toBeNull();
    expect(document.querySelector("svg[aria-hidden='true']")).not.toBeNull();
    expect(screen.getByRole("button", { name: "表で見る" })).toBe(toggle);
  });
});
