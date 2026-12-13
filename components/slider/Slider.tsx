"use client";

import { useEffect, useRef, type ChangeEvent, type InputHTMLAttributes } from "react";
import { cn } from "../../lib/cn.js";
import { formatNumber } from "../../lib/number.js";

export interface SliderProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "value" | "defaultValue" | "onChange" | "min" | "max" | "step" | "children" | "aria-valuetext"> {
  /** 今の値。状態は使う側で持つ */
  value: number;
  /** つまみを動かしたとき（押す、ドラッグする、矢印キー）に、動かした後の値で呼ぶ */
  onChange: (value: number) => void;
  /** いちばん小さい値。省いたときは0 */
  min?: number;
  /** いちばん大きい値。省いたときは100 */
  max?: number;
  /** 刻み。省いたときは1 */
  step?: number;
  /** 値の単位（「%」「件」「px」）。値の表示と読み上げ（aria-valuetext）の両方に付ける。英字で始まる単位だけ、数値との間に半角スペースを入れる */
  unit?: string;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// 数値に単位を付けて書く（docs/writing/date-and-number.md の「日付、数値、単位」）。
// 「12 px」のような英字の単位は半角スペースを挟み、「75%」「12件」のような記号と日本語の助数詞は続けて書く
export function formatSliderValue(value: number, unit = ""): string {
  const space = /^[A-Za-z]/.test(unit) ? " " : "";
  return `${formatNumber(value)}${space}${unit}`;
}

// 値の割合（0〜1）。範囲の外の値は、ネイティブの type="range" と同じく端に寄せる
function ratioOf(value: number, min: number, max: number): number {
  if (max <= min) return 0;
  return (Math.min(Math.max(value, min), max) - min) / (max - min);
}

// つまみ。ネイティブの type="range" のつまみを、ブラウザごとの擬似要素で描く。
// 箱は44×44px（size-11）にして押せる範囲を取り、12pxの透明な枠の内側だけに色を塗って、見た目は20pxの円にする。
// 擬似要素には Tailwind の box-sizing の初期設定が効かないので、box-border を付けて枠を44pxの中に収める。
// フォーカスの輪は、見た目の円の2px外に、outline を内側へずらして描く（outline は角の丸みに沿う）
const thumb = [
  "[&::-webkit-slider-thumb]:box-border [&::-webkit-slider-thumb]:size-11 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-12 [&::-webkit-slider-thumb]:border-transparent [&::-webkit-slider-thumb]:bg-background [&::-webkit-slider-thumb]:bg-clip-padding [&::-webkit-slider-thumb]:inset-ring-2 [&::-webkit-slider-thumb]:inset-ring-primary",
  "[&::-moz-range-thumb]:box-border [&::-moz-range-thumb]:size-11 [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-12 [&::-moz-range-thumb]:border-transparent [&::-moz-range-thumb]:bg-background [&::-moz-range-thumb]:bg-clip-padding [&::-moz-range-thumb]:inset-ring-2 [&::-moz-range-thumb]:inset-ring-primary",
  "focus-visible:[&::-webkit-slider-thumb]:outline-2 focus-visible:[&::-webkit-slider-thumb]:-outline-offset-10 focus-visible:[&::-webkit-slider-thumb]:outline-ring",
  "focus-visible:[&::-moz-range-thumb]:outline-2 focus-visible:[&::-moz-range-thumb]:-outline-offset-10 focus-visible:[&::-moz-range-thumb]:outline-ring",
].join(" ");

// 溝。ブラウザの溝と、Firefox の済んだ量（::-moz-range-progress）は透明にし、見た目は後ろに重ねた要素で描く。
// つまみの箱が見た目より12pxずつ大きいので、擬似要素の溝に色を塗ると、端でつまみの外に溝がはみ出すため
const track =
  "[&::-webkit-slider-runnable-track]:h-11 [&::-webkit-slider-runnable-track]:bg-transparent [&::-moz-range-track]:h-11 [&::-moz-range-track]:bg-transparent [&::-moz-range-progress]:bg-transparent";

// 値を範囲の中で選ぶスライダー。ネイティブの <input type="range">（role="slider"）で作り、
// 矢印キー、PageUp と PageDown、Home と End での操作と、min、max、step は、ブラウザに任せる。
// 名前は <Label htmlFor> か aria-label、aria-labelledby で付ける。値の表示は aria-valuetext と同じことを言うので、読み上げからは外す
export function Slider({ value, onChange, min = 0, max = 100, step = 1, unit, className, ...props }: SliderProps) {
  const ref = useRef<HTMLInputElement>(null);
  const named = Boolean(props["aria-label"] || props["aria-labelledby"]);
  // 描くたびではなく、名前のないスライダーになったときに1回だけ知らせる。<label htmlFor> は描いた後でないと分からない
  useEffect(() => {
    if (!named && !ref.current?.labels?.length) console.warn("Slider: <Label htmlFor> か aria-label で名前を付ける");
  }, [named]);

  const text = formatSliderValue(value, unit);
  const ratio = ratioOf(value, min, max);
  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    onChange(event.currentTarget.valueAsNumber);
  }

  return (
    <div className={cn("flex items-center gap-4 has-disabled:opacity-50", className)}>
      <div className="relative flex h-11 min-w-0 flex-1 items-center">
        {/* 見た目の溝。つまみの円の端（左右12px）から描き、済んだ量はつまみの中心まで塗る。
            つまみの中心は、端から22pxの位置から、幅から44pxを引いた分だけ動く。溝の中では、左端から10px＋割合×（溝の幅−20px） */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-3 h-2 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-primary" style={{ width: `calc(10px + ${ratio} * (100% - 20px))` }} />
        </div>
        <input
          ref={ref}
          type="range"
          {...props}
          min={min}
          max={max}
          step={step}
          value={value}
          aria-valuetext={text}
          onChange={handleChange}
          // lint-ignore INTERACTION-013 輪は thumb のクラスで、つまみに outline で描く（docs/components/slider.md の「スライダーの作り方」）
          className={cn("relative m-0 h-11 w-full cursor-pointer appearance-none bg-transparent outline-none disabled:cursor-not-allowed", track, thumb)}
        />
      </div>
      {/* 値の表示。min、max、今の値の文字を同じ升に重ね、いちばん長いものの幅を保つ。値が変わっても溝の幅が揺れない */}
      <span aria-hidden="true" className="grid shrink-0 text-right text-sm tabular-nums text-foreground">
        <span className="invisible col-start-1 row-start-1">{formatSliderValue(min, unit)}</span>
        <span className="invisible col-start-1 row-start-1">{formatSliderValue(max, unit)}</span>
        <span className="col-start-1 row-start-1">{text}</span>
      </span>
    </div>
  );
}
