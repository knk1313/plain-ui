// 折れ線の d。値のない項目（null）で線を切り、前後をつながない（docs/chart/reading.md の「値の書き方」）。
// LineChart と Sparkline で共通に使う
export function linePath(values: ReadonlyArray<number | null>, x: (i: number) => number, y: (value: number) => number): string {
  let d = "";
  let drawing = false;
  values.forEach((value, i) => {
    if (typeof value !== "number" || !Number.isFinite(value)) {
      drawing = false;
      return;
    }
    d += `${drawing ? "L" : "M"}${x(i)} ${y(value)}`;
    drawing = true;
  });
  return d;
}
