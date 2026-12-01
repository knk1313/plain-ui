import { fireEvent, render, screen, within } from "@testing-library/react";
import { BarList, type BarListProps } from "./BarList.js";

afterEach(() => {
  vi.restoreAllMocks();
});

const props: BarListProps = {
  label: "フォルダごとのドキュメント",
  description: "契約書のフォルダに、ドキュメントの半分が集まっています。",
  items: [
    { name: "2026年度の契約書と覚書", value: 1200 },
    { name: "会議の議事録", value: 300 },
    { name: "社内規程", value: 0 },
    { name: "集計中のフォルダ", value: null },
  ],
  unit: "件",
  valueLabel: "ドキュメントの数",
  categoryLabel: "フォルダ",
};

// 棒（読み上げから外した、幅を持つ要素）
function bars() {
  return Array.from(document.querySelectorAll<HTMLElement>("li [aria-hidden='true'] > div"));
}

describe("BarList", () => {
  it("図に、名前と要点の説明を結ぶ", () => {
    render(<BarList {...props} />);
    const figure = screen.getByRole("figure", { name: "フォルダごとのドキュメント" });
    const description = document.getElementById(figure.getAttribute("aria-describedby") ?? "");
    expect(description?.textContent).toBe("契約書のフォルダに、ドキュメントの半分が集まっています。");
  });

  it("項目の名前と値を、渡した順の番号つきのリストとして読める", () => {
    render(<BarList {...props} />);
    const list = screen.getByRole("list");
    expect(list.tagName).toBe("OL");
    expect(within(list).getAllByRole("listitem").map(item => item.textContent)).toEqual([
      "2026年度の契約書と覚書1,200件",
      "会議の議事録300件",
      "社内規程0件",
      "集計中のフォルダ値なし",
    ]);
  });

  it("いちばん大きい値の棒を幅いっぱいにし、0と値なしの棒は描かない", () => {
    render(<BarList {...props} />);
    expect(bars().map(bar => bar.style.width)).toEqual(["100%", "25%"]);
    expect(bars().every(bar => bar.classList.contains("bg-chart-1"))).toBe(true);
  });

  it("値の軸の名前と凡例は出さない", () => {
    render(<BarList {...props} />);
    expect(screen.queryByText("ドキュメントの数（件）")).toBeNull();
    expect(screen.queryByRole("list", { name: "凡例" })).toBeNull();
  });

  it("値の表に切り替えられる", () => {
    render(<BarList {...props} />);
    fireEvent.click(screen.getByRole("button", { name: "表で見る" }));
    const table = screen.getByRole("table", { name: "フォルダごとのドキュメント" });
    expect(within(table).getAllByRole("columnheader").map(cell => cell.textContent)).toEqual(["フォルダ", "ドキュメントの数"]);
    expect(within(table).getByRole("rowheader", { name: "会議の議事録" })).not.toBeNull();
    expect(within(table).getByText("1,200件")).not.toBeNull();
    expect(within(table).getByText("値なし")).not.toBeNull();
    expect(screen.queryByRole("list")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "グラフで見る" }));
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("値の名前を省くと、値の表の見出しを「値」にする", () => {
    render(<BarList {...props} valueLabel={undefined} categoryLabel={undefined} />);
    fireEvent.click(screen.getByRole("button", { name: "表で見る" }));
    expect(screen.getAllByRole("columnheader").map(cell => cell.textContent)).toEqual(["項目", "値"]);
  });

  it("値が1つもないときは、リストと切り替えの代わりに文を出す", () => {
    render(<BarList {...props} items={[]} emptyMessage="まだドキュメントがありません。" />);
    expect(screen.getByText("まだドキュメントがありません。")).not.toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("0より小さい値は棒を描かず、開発時に知らせる", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<BarList {...props} items={[{ name: "増えた", value: 10 }, { name: "減った", value: -5 }]} />);
    expect(bars().map(bar => bar.style.width)).toEqual(["100%"]);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain("BarList");
  });
});
