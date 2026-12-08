import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { installPopoverPolyfill, isPopoverOpen } from "../../test/popover.js";
import { BarChart, type BarChartProps } from "./BarChart.js";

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

const props: BarChartProps = {
  label: "窓口ごとの問い合わせ",
  description: "どの月もメールがいちばん多くなっています。",
  labels: ["4月", "5月", "6月"],
  series: [
    { name: "メール", values: [80, 1120, 140] },
    { name: "電話", values: [30, null, 52] },
  ],
  unit: "件",
  valueLabel: "問い合わせの数",
  categoryLabel: "月",
};

function tooltip() {
  return document.querySelector<HTMLElement>("[popover]");
}

describe("BarChart", () => {
  it("図に、名前と要点の説明を結ぶ", () => {
    render(<BarChart {...props} />);
    const figure = screen.getByRole("figure", { name: "窓口ごとの問い合わせ" });
    const description = document.getElementById(figure.getAttribute("aria-describedby") ?? "");
    expect(description?.textContent).toBe("どの月もメールがいちばん多くなっています。");
  });

  it("系列ごとに棒を描き、凡例と値の軸の名前を出す", () => {
    render(<BarChart {...props} />);
    // 値のない項目（null）の棒は描かない
    expect(document.querySelectorAll("svg[width] rect.fill-chart-1")).toHaveLength(3);
    expect(document.querySelectorAll("svg[width] > rect.stroke-chart-2")).toHaveLength(2);
    const legend = screen.getByRole("list", { name: "凡例" });
    expect(within(legend).getAllByRole("listitem").map(item => item.textContent)).toEqual(["メール", "電話"]);
    expect(screen.getByText("問い合わせの数（件）")).not.toBeNull();
  });

  it("図は読み上げから外し、値の表に切り替えられる", () => {
    render(<BarChart {...props} />);
    expect(document.querySelector("svg[aria-hidden='true']")).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "表で見る" }));
    const table = screen.getByRole("table", { name: "窓口ごとの問い合わせ" });
    expect(within(table).getAllByRole("columnheader").map(cell => cell.textContent)).toEqual(["月", "メール", "電話"]);
    expect(within(table).getByRole("rowheader", { name: "5月" })).not.toBeNull();
    expect(within(table).getByText("1,120件")).not.toBeNull();
    expect(within(table).getByText("値なし")).not.toBeNull();
    expect(document.querySelector("svg rect")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "グラフで見る" }));
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("値が1つもないときは、図と切り替えの代わりに文を出す", () => {
    render(<BarChart {...props} labels={[]} series={[{ name: "メール", values: [] }]} emptyMessage="まだ問い合わせがありません。" />);
    expect(screen.getByText("まだ問い合わせがありません。")).not.toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    expect(document.querySelector("svg")).toBeNull();
  });

  it("tableToggle を false にすると、ボタンを出さず図のまま、値の表は sr-only で残す", () => {
    render(<BarChart {...props} tableToggle={false} />);
    expect(screen.queryByRole("button", { name: "表で見る" })).toBeNull();
    expect(document.querySelector("svg")).not.toBeNull();
    const table = screen.getByRole("table", { name: "窓口ごとの問い合わせ" });
    expect(table.closest(".sr-only")).not.toBeNull();
    expect(within(table).getByRole("rowheader", { name: "5月" })).not.toBeNull();
  });

  it("title を false にすると、名前と説明は見た目から消し、figure の名前付けは残す", () => {
    render(<BarChart {...props} title={false} />);
    const figure = screen.getByRole("figure", { name: "窓口ごとの問い合わせ" });
    const label = screen.getByText("窓口ごとの問い合わせ");
    expect(label.className).toContain("sr-only");
    const description = document.getElementById(figure.getAttribute("aria-describedby") ?? "");
    expect(description?.className).toContain("sr-only");
  });

  it("マウスを乗せた項目の値をツールチップに出し、離すと Esc キーで消す", () => {
    render(<BarChart {...props} />);
    const target = document.querySelector<SVGRectElement>('svg rect[fill="transparent"]')!;
    // 600pxの幅のうち、右端に近い位置は3つ目の項目（6月）
    act(() => {
      fireEvent.pointerMove(target, { clientX: 560, clientY: 100, pointerType: "mouse" });
    });
    expect(isPopoverOpen(tooltip())).toBe(true);
    expect(tooltip()?.textContent).toContain("6月");
    expect(tooltip()?.textContent).toContain("メール140件");
    expect(tooltip()?.textContent).toContain("電話52件");
    act(() => {
      fireEvent.keyDown(document, { key: "Escape" });
    });
    expect(isPopoverOpen(tooltip())).toBe(false);
  });

  it("タッチの画面では、項目を押したらツールチップを出し、ほかの所を押したら消す", () => {
    render(<BarChart {...props} />);
    const target = document.querySelector<SVGRectElement>('svg rect[fill="transparent"]')!;
    // 指を動かしただけでは出さない
    act(() => {
      fireEvent.pointerMove(target, { clientX: 560, clientY: 100, pointerType: "touch" });
    });
    expect(isPopoverOpen(tooltip())).toBe(false);
    // 押して離すと出す。離した後の pointerleave では消さない
    act(() => {
      fireEvent.pointerDown(target, { clientX: 560, clientY: 100, pointerType: "touch" });
      fireEvent.pointerUp(target, { clientX: 560, clientY: 100, pointerType: "touch" });
      fireEvent.pointerLeave(target, { pointerType: "touch" });
    });
    expect(isPopoverOpen(tooltip())).toBe(true);
    expect(tooltip()?.textContent).toContain("6月");
    // 図の中のほかの項目を押すと、その項目に変える
    act(() => {
      fireEvent.pointerDown(target, { clientX: 100, clientY: 100, pointerType: "touch" });
      fireEvent.pointerUp(target, { clientX: 100, clientY: 100, pointerType: "touch" });
    });
    expect(isPopoverOpen(tooltip())).toBe(true);
    expect(tooltip()?.textContent).toContain("4月");
    // 図の外を押すと消す
    act(() => {
      fireEvent.pointerDown(document.body, { pointerType: "touch" });
    });
    expect(isPopoverOpen(tooltip())).toBe(false);
  });

  it("タッチで押したまま画面を動かしたときは、ツールチップを出さない", () => {
    render(<BarChart {...props} />);
    const target = document.querySelector<SVGRectElement>('svg rect[fill="transparent"]')!;
    act(() => {
      fireEvent.pointerDown(target, { clientX: 560, clientY: 100, pointerType: "touch" });
      fireEvent.pointerCancel(target, { pointerType: "touch" });
      fireEvent.pointerUp(target, { clientX: 560, clientY: 100, pointerType: "touch" });
    });
    expect(isPopoverOpen(tooltip())).toBe(false);
  });

  it("系列が6つ以上のときは、開発時に知らせる", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const series = Array.from({ length: 6 }, (_, i) => ({ name: `系列${i + 1}`, values: [1, 2, 3] }));
    render(<BarChart {...props} series={series} />);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain("CHART-008");
  });

  it("emphasis で選んだ系列だけ通常の色で描き、ほかはグレーにする。凡例は全系列分出す", () => {
    render(<BarChart {...props} emphasis="電話" />);
    // 強調した「電話」は通常どおり stroke-chart-2（模様つき）、「メール」はグレーの塗りつぶしになる
    expect(document.querySelectorAll("svg[width] > rect.stroke-chart-2")).toHaveLength(2);
    expect(document.querySelectorAll("svg[width] > rect.fill-muted-foreground")).toHaveLength(3);
    expect(document.querySelectorAll("svg[width] > rect.fill-chart-1")).toHaveLength(0);
    const legend = screen.getByRole("list", { name: "凡例" });
    expect(within(legend).getAllByRole("listitem").map(item => item.textContent)).toEqual(["メール", "電話"]);
  });

  it("emphasis に一致する系列がないときは、強調なしと同じに描く", () => {
    render(<BarChart {...props} emphasis="存在しない系列" />);
    expect(document.querySelectorAll("svg[width] > rect.fill-chart-1")).toHaveLength(3);
    expect(document.querySelectorAll("svg[width] > rect.fill-muted-foreground")).toHaveLength(0);
  });

  it("diverging は、基準値より大きい値をブルー、小さい値をオレンジで塗り分ける", () => {
    render(
      <BarChart
        label="賛否"
        description="賛成が反対を上回っています。"
        labels={["設問1", "設問2", "設問3"]}
        series={[{ name: "差", values: [20, -10, 5] }]}
        diverging
      />,
    );
    expect(document.querySelectorAll("svg[width] > rect.stroke-chart-2")).toHaveLength(2);
    expect(document.querySelectorAll("svg[width] > rect.stroke-chart-3")).toHaveLength(1);
  });

  it("diverging で baseline を渡すと、その値を起点に棒を伸ばし、破線の基準線を引く", () => {
    render(
      <BarChart
        label="得点"
        description="基準の60点を上回る生徒がほとんどです。"
        labels={["Aさん", "Bさん"]}
        series={[{ name: "得点", values: [80, 40] }]}
        diverging
        baseline={60}
      />,
    );
    expect(document.querySelector("svg[width] > line.stroke-muted-foreground")).not.toBeNull();
    expect(document.querySelectorAll("svg[width] > rect.stroke-chart-2")).toHaveLength(1);
    expect(document.querySelectorAll("svg[width] > rect.stroke-chart-3")).toHaveLength(1);
  });

  it("diverging を系列が2つ以上のグラフで使うと、開発時に知らせる", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<BarChart {...props} diverging />);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain("diverging");
  });
});
