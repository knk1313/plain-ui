// ストーリーで使う、グラフにマウスを乗せる操作。
// 描く範囲に重ねた透明な受け皿の、count 個に分けた帯のうち n 番目の中央に、マウスを動かす
export function hoverChartBand(canvasElement: HTMLElement, n: number, count: number): void {
  const target = canvasElement.querySelector<SVGRectElement>('svg rect[fill="transparent"]');
  if (!target) return;
  const rect = target.getBoundingClientRect();
  const clientX = rect.left + (rect.width / count) * (n + 0.5);
  const clientY = rect.top + rect.height / 2;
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
