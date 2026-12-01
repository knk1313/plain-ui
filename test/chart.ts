// ストーリーで使う、グラフにマウスを乗せる操作。
// 描く範囲に重ねた透明な受け皿の、count 個に分けた帯のうち n 番目の中央に、マウスを動かす。
// axis は項目を並べる向き。省いたときは横に分け、段階を縦に並べるファネルは "y" で縦に分ける
export function hoverChartBand(canvasElement: HTMLElement, n: number, count: number, axis: "x" | "y" = "x"): void {
  const target = canvasElement.querySelector<SVGRectElement>('svg rect[fill="transparent"]');
  if (!target) return;
  const rect = target.getBoundingClientRect();
  const clientX = axis === "x" ? rect.left + (rect.width / count) * (n + 0.5) : rect.left + rect.width / 2;
  const clientY = axis === "x" ? rect.top + rect.height / 2 : rect.top + (rect.height / count) * (n + 0.5);
  target.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientX, clientY, pointerType: "mouse" }));
}

// ヒートマップで使う。描く範囲を横に count 個、縦に rows 個に分けたセルのうち、col 列目、row 行目の中央に、マウスを動かす
export function hoverChartCell(canvasElement: HTMLElement, col: number, count: number, row: number, rows: number): void {
  const target = canvasElement.querySelector<SVGRectElement>('svg rect[fill="transparent"]');
  if (!target) return;
  const rect = target.getBoundingClientRect();
  const clientX = rect.left + (rect.width / count) * (col + 0.5);
  const clientY = rect.top + (rect.height / rows) * (row + 0.5);
  target.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientX, clientY, pointerType: "mouse" }));
}
