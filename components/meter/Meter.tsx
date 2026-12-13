"use client";

import { useEffect, useId, useRef, type MeterHTMLAttributes } from "react";
import { cn } from "../../lib/cn.js";
import { formatNumber } from "../../lib/number.js";

/** 値がどの範囲にあるか。good は良い範囲、fair は注意の範囲、poor は悪い範囲 */
export type MeterLevel = "good" | "fair" | "poor";

export interface MeterProps
  extends Omit<MeterHTMLAttributes<HTMLMeterElement>, "value" | "min" | "max" | "low" | "high" | "optimum" | "children"> {
  /** 今の量 */
  value: number;
  /** 範囲の最小。省いたときは0 */
  min?: number;
  /** 範囲の最大。省いたときは100 */
  max?: number;
  /** これより小さい値を「低い」とみなす境目。low、high、optimum のどれかを渡すと、良い・注意・悪いの範囲を色と文字で示す */
  low?: number;
  /** これより大きい値を「高い」とみなす境目 */
  high?: number;
  /** いちばん良い値。low より小さければ低いほど良く、high より大きければ高いほど良い。省いたときは範囲の真ん中 */
  optimum?: number;
  /** 棒の右に出す値の文字（「38.2 GB / 50 GB」）。省いたときは、範囲の中の割合を「76%」のように出す */
  valueText?: string;
  /** 範囲を示す文字。省いたときは「良い」「注意」「悪い」。「空きあり」「残りわずか」のように、何が良いのかを書くとよい */
  levelLabels?: Partial<Record<MeterLevel, string>>;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

const DEFAULT_LEVEL_LABELS: Record<MeterLevel, string> = { good: "良い", fair: "注意", poor: "悪い" };

// 棒の見た目。ネイティブの <meter> の既定の見た目を外し、溝を bg-muted で描く（Progress と同じ太さと角）。
// Chrome と Safari は ::-webkit-meter-bar と ::-webkit-meter-*-value、Firefox は要素そのものと ::-moz-meter-bar に描く
const bar =
  "block h-2 w-full min-w-0 flex-1 appearance-none overflow-hidden rounded-full border-0 bg-muted [&::-webkit-meter-bar]:h-2 [&::-webkit-meter-bar]:rounded-full [&::-webkit-meter-bar]:border-0 [&::-webkit-meter-bar]:bg-muted [&::-webkit-meter-bar]:bg-none";

// 量の色。ブラウザーが選ぶ色の擬似要素（optimum、suboptimum、even-less-good）のどれにも、部品が決めた範囲の色を塗る。
// 文字の範囲と色の範囲を、同じ計算（levelOf）から決め、境目の値でずれないようにする
const FILL: Record<MeterLevel | "none", string> = {
  none: "[&::-webkit-meter-optimum-value]:bg-primary [&::-webkit-meter-suboptimum-value]:bg-primary [&::-webkit-meter-even-less-good-value]:bg-primary [&::-webkit-meter-optimum-value]:bg-none [&::-webkit-meter-suboptimum-value]:bg-none [&::-webkit-meter-even-less-good-value]:bg-none [&::-moz-meter-bar]:bg-primary [&::-moz-meter-bar]:bg-none",
  good: "[&::-webkit-meter-optimum-value]:bg-success-solid [&::-webkit-meter-suboptimum-value]:bg-success-solid [&::-webkit-meter-even-less-good-value]:bg-success-solid [&::-webkit-meter-optimum-value]:bg-none [&::-webkit-meter-suboptimum-value]:bg-none [&::-webkit-meter-even-less-good-value]:bg-none [&::-moz-meter-bar]:bg-success-solid [&::-moz-meter-bar]:bg-none",
  fair: "[&::-webkit-meter-optimum-value]:bg-warning-solid [&::-webkit-meter-suboptimum-value]:bg-warning-solid [&::-webkit-meter-even-less-good-value]:bg-warning-solid [&::-webkit-meter-optimum-value]:bg-none [&::-webkit-meter-suboptimum-value]:bg-none [&::-webkit-meter-even-less-good-value]:bg-none [&::-moz-meter-bar]:bg-warning-solid [&::-moz-meter-bar]:bg-none",
  poor: "[&::-webkit-meter-optimum-value]:bg-danger-solid [&::-webkit-meter-suboptimum-value]:bg-danger-solid [&::-webkit-meter-even-less-good-value]:bg-danger-solid [&::-webkit-meter-optimum-value]:bg-none [&::-webkit-meter-suboptimum-value]:bg-none [&::-webkit-meter-even-less-good-value]:bg-none [&::-moz-meter-bar]:bg-danger-solid [&::-moz-meter-bar]:bg-none",
};

// 範囲の文字の色。色だけに頼らず、文字の言葉でも範囲を伝える
const LEVEL_TEXT: Record<MeterLevel, string> = {
  good: "text-success-text",
  fair: "text-warning-text",
  poor: "text-danger-text",
};

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

/**
 * 値がどの範囲にあるかを、HTML の <meter> と同じ決め方で返す（HTML Standard の meter 要素の「gauge region」）。
 * low、high は min と max の中に、optimum も min と max の中に寄せてから比べる
 */
function levelOf({ value, min = 0, max = 100, low, high, optimum }: Pick<MeterProps, "value" | "min" | "max" | "low" | "high" | "optimum">): MeterLevel {
  const top = Math.max(max, min);
  const v = clamp(value, min, top);
  const lo = clamp(low ?? min, min, top);
  const hi = clamp(high ?? top, lo, top);
  const best = clamp(optimum ?? (min + top) / 2, min, top);
  if (best < lo) return v < lo ? "good" : v <= hi ? "fair" : "poor";
  if (best > hi) return v > hi ? "good" : v >= lo ? "fair" : "poor";
  return v >= lo && v <= hi ? "good" : "fair";
}

// 範囲の中の割合（0〜100の整数）
function percentOf(value: number, min: number, max: number): number {
  const total = max - min;
  if (total <= 0) return 100;
  return Math.round(((clamp(value, min, max) - min) / total) * 100);
}

// 決まった範囲の中の量（容量、点数、残りの量）を示す棒。ネイティブの <meter>（role="meter"）で作る。
// 処理の進み具合を示す Progress とは分ける（docs/components/meter.md）。
// 名前は <Label htmlFor> か aria-label、aria-labelledby で付ける。見える値の文字は読み上げから外し、
// valueText を渡したときは同じ文字を棒の aria-valuetext にして、単位と全体の量まで読ませる。範囲の文字は aria-describedby で棒に結ぶ
export function Meter({
  value,
  min = 0,
  max = 100,
  low,
  high,
  optimum,
  valueText,
  levelLabels,
  className,
  ...props
}: MeterProps) {
  const ref = useRef<HTMLMeterElement>(null);
  const levelId = useId();
  const named = Boolean(props["aria-label"] || props["aria-labelledby"]);
  // 描くたびではなく、名前のない棒になったときに1回だけ知らせる。<label htmlFor> は描いた後でないと分からない
  useEffect(() => {
    if (!named && !ref.current?.labels?.length) console.warn("Meter: <Label htmlFor> か aria-label で名前を付ける");
  }, [named]);

  // low、high、optimum のどれもないときは、良い・悪いを決めない。棒は primary で塗り、範囲の文字を出さない
  const ranged = low !== undefined || high !== undefined || optimum !== undefined;
  const level = ranged ? levelOf({ value, min, max, low, high, optimum }) : undefined;
  const levelLabel = level && (levelLabels?.[level] ?? DEFAULT_LEVEL_LABELS[level]);

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <meter
        ref={ref}
        {...props}
        value={value}
        min={min}
        max={max}
        low={low}
        high={high}
        optimum={optimum}
        aria-valuetext={valueText ?? props["aria-valuetext"]}
        aria-describedby={cn(props["aria-describedby"], level && levelId) || undefined}
        className={cn(bar, FILL[level ?? "none"])}
      />
      <span aria-hidden="true" className="shrink-0 text-sm tabular-nums text-muted-foreground">
        {valueText ?? `${formatNumber(percentOf(value, min, max))}%`}
      </span>
      {level && (
        <span id={levelId} className={cn("shrink-0 text-sm font-medium", LEVEL_TEXT[level])}>
          {levelLabel}
        </span>
      )}
    </div>
  );
}
