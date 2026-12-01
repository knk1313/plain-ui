import type { ReactNode } from "react";

export interface LegendItem {
  name: string;
  /** 系列の見本（BarSwatch、LineSwatch）。色に加えて、模様や線の種類、印の形を見せる */
  swatch: ReactNode;
  /** 名前の後ろに書く値（「320 kcal」「40%」）。軸を持たず、値を図に書けないグラフ（RadialChart、StackedBar）が渡す。省いたときは名前だけ */
  value?: string;
}

// 凡例。系列が2つ以上のときに、図の上に、系列の順で並べる（docs/chart/reading.md の「凡例」）。
// 見本と名前と値は S、項目どうしは M、折り返した行どうしは S にする（docs/chart/size-and-spacing.md の「間隔」）
export function Legend({ items }: { items: readonly LegendItem[] }) {
  return (
    <ul aria-label="凡例" className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
      {items.map((item, i) => (
        <li key={i} className="flex items-center gap-2">
          {item.swatch}
          <span className="text-trim">{item.name}</span>
          {item.value !== undefined && <span className="text-trim tabular-nums text-muted-foreground">{item.value}</span>}
        </li>
      ))}
    </ul>
  );
}
