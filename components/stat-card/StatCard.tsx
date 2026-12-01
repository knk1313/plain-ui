import { ArrowDownIcon, ArrowUpIcon, MinusIcon, type LucideIcon } from "lucide-react";
import { cn } from "../../lib/cn.js";
import { Card } from "../card/Card.js";
import { formatValue } from "../chart/format.js";
import { Sparkline } from "../chart/Sparkline.js";

export interface StatCardProps {
  /** 何の数値か（「今月の問い合わせ」）。数値の上に出す */
  label: string;
  /** 主役の数値。値がないときは null にし、「値なし」と出す */
  value: number | null;
  /** 値の単位（「件」「%」「MB」）。値の書き方は docs/writing/date-and-number.md の「日付、数値、単位」に従う */
  unit?: string;
  /** 前の期間との差（今の値から前の期間の値を引いた数）。省いたときと null のときは、差の行を出さない */
  change?: number | null;
  /** 差の単位。省いたときは unit と同じ。率の差は「ポイント」にする */
  changeUnit?: string;
  /** 比べた前の期間の名前（「先月」「前の週」）。「先月から」の形で、差の後ろに出す。省いたときは「前の期間」 */
  comparison?: string;
  /** 小さな折れ線に描く、古い順の値。今の値を最後に入れる。省いたときは、折れ線を出さない */
  trend?: ReadonlyArray<number | null>;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

type Direction = "up" | "down" | "flat";

const icons: Record<Direction, LucideIcon> = {
  up: ArrowUpIcon,
  down: ArrowDownIcon,
  flat: MinusIcon,
};

// 見せる差の符号。マイナスは、ハイフンではなく負の記号（U+2212）で書く
const signs: Record<Direction, string> = {
  up: "+",
  down: "−",
  flat: "±",
};

// 読み上げる差の文。符号や矢印を読ませず、増えたか減ったかを言葉で伝える
function spokenChange(direction: Direction, amount: string, comparison: string): string {
  if (direction === "flat") return `${comparison}から変わりません。`;
  return `${comparison}から${amount}${direction === "up" ? "増えました" : "減りました"}。`;
}

// 数値、単位、前の期間との差、小さな折れ線を1枚のカードにまとめる。
// 増えるのが良いとは限らないので、差を良し悪しの色で塗らない。向きは、矢印のアイコンと符号と、読み上げの文で伝える
export function StatCard({ label, value, unit, change, changeUnit = unit, comparison = "前の期間", trend, className }: StatCardProps) {
  const delta = typeof change === "number" && Number.isFinite(change) ? change : null;
  const direction: Direction = delta === null || delta === 0 ? "flat" : delta > 0 ? "up" : "down";
  const Icon = icons[direction];
  const amount = delta === null ? "" : formatValue(Math.abs(delta), changeUnit);

  return (
    <Card className={cn("space-y-4", className)}>
      <div className="space-y-2">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="text-4xl font-bold leading-none">{formatValue(value, unit)}</p>
      </div>
      {delta !== null && (
        <p className="text-sm">
          {/* 見た目の行は読み上げから外し、同じ内容を文で読み上げる */}
          <span aria-hidden="true" className="flex flex-wrap items-center gap-x-2">
            <span className="inline-flex items-center gap-2">
              <Icon className="size-4 text-icon" />
              <span className="text-trim">{`${signs[direction]}${amount}`}</span>
            </span>
            <span className="text-trim text-muted-foreground">{`${comparison}から`}</span>
          </span>
          <span className="sr-only">{spokenChange(direction, amount, comparison)}</span>
        </p>
      )}
      {trend && trend.length > 1 && <Sparkline values={trend} />}
    </Card>
  );
}
