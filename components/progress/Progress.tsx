"use client";

import { useEffect, useRef, type ProgressHTMLAttributes } from "react";
import { cn } from "../../lib/cn.js";
import { formatNumber } from "../../lib/number.js";

export interface ProgressProps extends Omit<ProgressHTMLAttributes<HTMLProgressElement>, "value" | "max" | "children"> {
  /** 済んだ量。省くと値なし（全体の量がまだ分からない）の見た目になる */
  value?: number;
  /** 全体の量。省いたときは100 */
  max?: number;
  /** 棒の右に、済んだ割合を「40%」のように出す。値なしのときは出さない */
  showValue?: boolean;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// 棒の見た目。ネイティブの <progress> の既定の見た目を外し、溝を bg-muted、済んだ量を bg-primary で描く。
// Chrome と Safari は ::-webkit-progress-bar と ::-webkit-progress-value、Firefox は要素そのものと ::-moz-progress-bar に描く
const bar =
  "block h-2 w-full min-w-0 flex-1 appearance-none overflow-hidden rounded-full border-0 bg-muted [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:bg-primary [&::-moz-progress-bar]:bg-primary";

// 値なしの見た目。済んだ量の色を、端の消えたぼかしで溝の全体に描き、明滅させる。
// 端に区切りがないので、決まった量まで進んだ棒には見えない。動きを減らす設定では明滅させず、ぼかしだけを残す
const indeterminate =
  // lint-ignore COLOR-009 値なしの棒は端の消えたぼかしで描くと docs/components/progress.md で決めている（docs/color/neutral.md の COLOR-009 の例外）
  "indeterminate:bg-linear-to-r indeterminate:from-muted indeterminate:via-primary indeterminate:to-muted indeterminate:animate-pulse motion-reduce:animate-none indeterminate:[&::-webkit-progress-bar]:bg-transparent indeterminate:[&::-moz-progress-bar]:bg-transparent";

// 済んだ割合（0〜100の整数）。範囲の外の値は、ネイティブの <progress> と同じく端に寄せる
function percentOf(value: number, max: number): number {
  const total = max > 0 ? max : 1;
  return Math.round((Math.min(Math.max(value, 0), total) / total) * 100);
}

// 処理の進み具合を示す棒。ネイティブの <progress>（role="progressbar"）で作り、値と全体の量は読み上げにもそのまま伝わる。
// 名前は <Label htmlFor> か aria-label、aria-labelledby で付ける。値の文字は棒と同じことを言うので、読み上げからは外す
export function Progress({ value, max = 100, showValue = false, className, ...props }: ProgressProps) {
  const ref = useRef<HTMLProgressElement>(null);
  const named = Boolean(props["aria-label"] || props["aria-labelledby"]);
  // 描くたびではなく、名前のない棒になったときに1回だけ知らせる。<label htmlFor> は描いた後でないと分からない
  useEffect(() => {
    if (!named && !ref.current?.labels?.length) console.warn("Progress: <Label htmlFor> か aria-label で名前を付ける");
  }, [named]);

  const known = value !== undefined;
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <progress ref={ref} {...props} value={value} max={max} className={cn(bar, indeterminate)} />
      {showValue && known && (
        <span aria-hidden="true" className="shrink-0 text-sm tabular-nums text-muted-foreground">
          {formatNumber(percentOf(value, max))}%
        </span>
      )}
    </div>
  );
}
