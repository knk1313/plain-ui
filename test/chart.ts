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

// レーダーチャートで、count 本の軸のうち n 番目の軸の上に、マウスを動かす。
// 図に重ねた透明な受け皿（円）の中心から、n 番目の軸の向きへ、半径の半分だけ進んだ位置にする
export function hoverRadarAxis(canvasElement: HTMLElement, n: number, count: number): void {
  const target = canvasElement.querySelector<SVGCircleElement>('svg circle[fill="transparent"]');
  if (!target) return;
  const rect = target.getBoundingClientRect();
  const angle = -Math.PI / 2 + (2 * Math.PI * n) / count;
  const clientX = rect.left + rect.width / 2 + (rect.width / 4) * Math.cos(angle);
  const clientY = rect.top + rect.height / 2 + (rect.height / 4) * Math.sin(angle);
  target.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientX, clientY, pointerType: "mouse" }));
}
