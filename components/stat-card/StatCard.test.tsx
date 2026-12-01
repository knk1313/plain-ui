import { render, screen } from "@testing-library/react";
import { StatCard } from "./StatCard.js";

describe("StatCard", () => {
  it("名前と、単位を付けた数値を書く", () => {
    render(<StatCard label="今月の問い合わせ" value={1204} unit="件" />);
    expect(screen.getByText("今月の問い合わせ")).toBeTruthy();
    expect(screen.getByText("1,204件")).toBeTruthy();
  });

  it("値がないときは「値なし」と書く", () => {
    render(<StatCard label="今月の問い合わせ" value={null} unit="件" />);
    expect(screen.getByText("値なし")).toBeTruthy();
  });

  it("増えた差を、符号と矢印で見せ、文で読み上げる", () => {
    const { container } = render(<StatCard label="今月の問い合わせ" value={1204} unit="件" change={128} comparison="先月" />);
    expect(screen.getByText("+128件")).toBeTruthy();
    expect(screen.getByText("先月から128件増えました。").className).toContain("sr-only");
    expect(container.querySelector(".lucide-arrow-up")).not.toBeNull();
    // 見た目の行は読み上げから外す
    expect(screen.getByText("+128件").closest("[aria-hidden='true']")).not.toBeNull();
  });

  it("減った差は、負の記号と下向きの矢印で見せる", () => {
    const { container } = render(<StatCard label="未対応" value={36} unit="件" change={-12} comparison="先月" />);
    expect(screen.getByText("−12件")).toBeTruthy();
    expect(screen.getByText("先月から12件減りました。")).toBeTruthy();
    expect(container.querySelector(".lucide-arrow-down")).not.toBeNull();
  });

  it("差が0のときは、変わらないと読み上げる", () => {
    render(<StatCard label="担当者の数" value={8} unit="人" change={0} />);
    expect(screen.getByText("±0人")).toBeTruthy();
    expect(screen.getByText("前の期間から変わりません。")).toBeTruthy();
  });

  it("差の単位を、値の単位と別に渡せる", () => {
    render(<StatCard label="返信率" value={92.5} unit="%" change={3.5} changeUnit="ポイント" comparison="先月" />);
    expect(screen.getByText("92.5%")).toBeTruthy();
    expect(screen.getByText("先月から3.5ポイント増えました。")).toBeTruthy();
  });

  it("差を良し悪しの色で塗らない", () => {
    const { container } = render(<StatCard label="未対応" value={36} change={-12} />);
    expect(container.innerHTML).not.toMatch(/danger|success|warning/);
  });

  it("差を省いたときは、差の行を出さない", () => {
    render(<StatCard label="ドキュメントの数" value={12800} />);
    expect(screen.queryByText(/前の期間から/)).toBeNull();
  });

  it("小さな折れ線は読み上げから外し、値のない期間で線を切る", () => {
    const { container } = render(<StatCard label="容量" value={12.8} unit="GB" trend={[8, 9, null, 10, 12.8]} />);
    const svg = container.querySelector("svg[aria-hidden='true'][viewBox]");
    expect(svg).not.toBeNull();
    const d = svg?.querySelector("path")?.getAttribute("d") ?? "";
    expect(d.match(/M/g)).toHaveLength(2);
  });

  it("小さな折れ線は、0 から始めず、値のいちばん小さいものを下の端にする", () => {
    const { container } = render(<StatCard label="容量" value={100} trend={[50, 75, 100]} />);
    const d = container.querySelector("svg path")?.getAttribute("d");
    expect(d).toBe("M0 100L50 50L100 0");
  });

  it("推移の値がすべて同じときは、高さの中央に横の線を引く", () => {
    const { container } = render(<StatCard label="容量" value={100} trend={[100, 100]} />);
    const d = container.querySelector("svg path")?.getAttribute("d");
    expect(d).toBe("M0 50L100 50");
  });

  it("推移の値が1つ以下のときは、折れ線を出さない", () => {
    const { container } = render(<StatCard label="容量" value={100} trend={[100]} />);
    expect(container.querySelector("svg[viewBox='0 0 100 100']")).toBeNull();
  });
});
