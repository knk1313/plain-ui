"use client";

import { useEffect, useId, useRef, useState, type InputHTMLAttributes, type KeyboardEvent } from "react";
import { MinusIcon, PlusIcon } from "lucide-react";
import { cn } from "../../lib/cn.js";
import { isImeKey } from "../../lib/ime.js";

type NativeInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "role" | "value" | "defaultValue" | "onChange" | "className" | "min" | "max" | "step" | "inputMode" | "children"
>;

export interface NumberFieldProps extends NativeInputProps {
  /** 値。空のときは null。省いたときは、部品の中に持つ */
  value?: number | null;
  /** value を省いたときの、初めの値 */
  defaultValue?: number | null;
  /** 値が確定したときに呼ぶ（入力欄から離れたとき、Enter キー、増減のボタンと矢印キー）。入力中の1文字ごとには呼ばない */
  onChange?: (value: number | null) => void;
  /** 最小の値。省いたときは下限なし */
  min?: number;
  /** 最大の値。省いたときは上限なし */
  max?: number;
  /** 増減のボタンと矢印キーで動かす幅。小数の桁もこの値に合わせる。省いたときは 1 */
  step?: number;
  /** 値の後ろに出す単位（「円」「%」「MB」）。読み上げでは値に続けて読む */
  unit?: string;
  /**
   * 増やす・減らすボタンの置き場所。省いたときは "end" で、入力欄の右に2つ並べる。
   * "sides" にすると、減らすボタンを左、増やすボタンを右に置き、値を真ん中に寄せる（カウンター）。
   * 人数や個数のように、小さな数をボタンで1つずつ動かすことが多い欄に使う
   */
  buttons?: "end" | "sides";
  /** 外側の配置（余白と幅）だけに使う。入力欄ではなく、増減のボタンを含む外側の要素に付く */
  className?: string;
}

// 刻みの小数の桁数。0.1 なら 1、0.25 なら 2
function decimalsOf(step: number): number {
  const text = String(step);
  const exponent = text.match(/e-(\d+)$/);
  if (exponent) return Number(exponent[1]);
  return text.includes(".") ? text.split(".")[1].length : 0;
}

// 3桁ごとに「,」で区切り、小数は必要な桁だけ書く（docs/writing/date-and-number.md の「日付、数値、単位」）
function format(value: number | null, decimals: number): string {
  if (value === null) return "";
  return new Intl.NumberFormat("ja-JP", { maximumFractionDigits: decimals }).format(value);
}

// 入力欄の文字を数値に読む。全角の数字と記号を半角にそろえ、桁区切りと空白を除く。空なら null、読めなければ undefined
function parse(text: string): number | null | undefined {
  const normalized = text
    .normalize("NFKC")
    .replace(/[,\s]/g, "")
    // 日本語の入力で入りやすい長音符やダッシュを、マイナスとして読む
    .replace(/[ー−‐–—]/g, "-");
  if (normalized === "") return null;
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(normalized)) return undefined;
  return Number(normalized);
}

// 単位の記号（MB、kg）は数値との間に半角スペースを入れ、「%」と日本語の助数詞は続けて書く（docs/writing.md）
function withUnit(text: string, unit: string | undefined): string {
  if (!unit || text === "") return text;
  return /^[A-Za-z]/.test(unit) ? `${text} ${unit}` : `${text}${unit}`;
}

// 数値を入力する欄。WAI-ARIA の Spinbutton パターンで、type="text" の入力欄に role="spinbutton" を付けて作る。
// ネイティブの type="number" は、桁区切りを出せず、フォーカス中のホイールで値が変わり、増減のボタンが44pxに届かないため使わない
// （docs/components/number-field.md の「数値フィールドの作り方」）
export function NumberField({
  value,
  defaultValue = null,
  onChange,
  min,
  max,
  step = 1,
  unit,
  buttons = "end",
  className,
  name,
  disabled,
  readOnly,
  onBlur,
  onKeyDown,
  ...props
}: NumberFieldProps) {
  const inputId = useId();
  const id = props.id ?? inputId;
  const inputRef = useRef<HTMLInputElement>(null);
  const decimals = decimalsOf(step);

  const [internal, setInternal] = useState<number | null>(defaultValue);
  const current = value !== undefined ? value : internal;

  // 入力欄の文字。確定するまでは打った文字のまま持ち、確定したら区切りを付けた形に書き直す
  const [text, setText] = useState(() => format(current, decimals));
  // 外から値が変わったときは、入力欄の文字をその値にそろえる
  const [prevValue, setPrevValue] = useState(current);
  if (current !== prevValue) {
    setPrevValue(current);
    setText(format(current, decimals));
  }

  // 名前のないまま描いたときに、1回だけ知らせる（Combobox と同じ形）
  const unlabeled = !props["aria-label"] && !props["aria-labelledby"] && !props.id;
  useEffect(() => {
    if (unlabeled) console.warn("NumberField: aria-label か aria-labelledby で名前を付けるか、Field で包む");
  }, [unlabeled]);

  // 最小・最大の中に収め、最小（なければ0）から数えた刻みにそろえる。浮動小数の誤差は刻みの桁で丸める
  function normalize(next: number): number {
    const base = min ?? 0;
    let snapped = base + Math.round((next - base) / step) * step;
    if (min !== undefined && snapped < min) snapped = min;
    if (max !== undefined && snapped > max) snapped = max;
    return Number(snapped.toFixed(decimals));
  }

  function commit(next: number | null) {
    const normalized = next === null ? null : normalize(next);
    setText(format(normalized, decimals));
    if (normalized === current) return;
    if (value === undefined) setInternal(normalized);
    onChange?.(normalized);
  }

  // 打った文字を確定する。読めない文字なら、前の値に戻す。
  // 文字を変えていなければ、何もしない。Tab キーで通っただけで、刻みに合わない値や範囲の外の値を書き換えない
  function commitText(): number | null {
    if (text === format(current, decimals)) return current;
    const parsed = parse(text);
    const next = parsed === undefined ? current : parsed;
    commit(next);
    return next === null ? null : normalize(next);
  }

  // 打ちかけの文字を先に確定してから、刻みの数だけ動かす。空なら、最小（なければ0）から始める
  function stepBy(count: number) {
    const parsed = parse(text);
    const base = parsed === undefined || parsed === null ? (current ?? null) : parsed;
    if (base === null) {
      commit(min ?? (max !== undefined && max < 0 ? max : 0));
      return;
    }
    commit(normalize(base) + count * step);
  }

  const inactive = Boolean(disabled || readOnly);
  const canDecrease = !inactive && (min === undefined || current === null || current > min);
  const canIncrease = !inactive && (max === undefined || current === null || current < max);

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || inactive) return;
    // かな漢字の変換を確定する Enter では、確定しない
    if (isImeKey(event.nativeEvent)) return;
    // PageUp と PageDown は、刻みの10倍を動かす（WAI-ARIA の Spinbutton パターンの任意のキー）
    const moves: Record<string, number> = { ArrowUp: 1, ArrowDown: -1, PageUp: 10, PageDown: -10 };
    if (event.key in moves) {
      event.preventDefault();
      stepBy(moves[event.key]);
    } else if (event.key === "Home" && min !== undefined) {
      event.preventDefault();
      commit(min);
    } else if (event.key === "End" && max !== undefined) {
      event.preventDefault();
      commit(max);
    } else if (event.key === "Enter") {
      // Enter は値を確定するだけで止めず、フォームの送信はブラウザーに任せる
      commitText();
    }
  };

  // 負の数も小数もない値なら数字のキーボード、小数があるなら小数点付きのキーボードを出す。
  // 負の数を入れられるときは、マイナスの記号のないキーボードを避けて、文字のキーボードにする
  const inputMode = min !== undefined && min >= 0 ? (decimals > 0 ? "decimal" : "numeric") : "text";

  // 増減のボタンは、枠の内側の高さ（42px）に合わせ、見えない ::after を上下に枠線の1pxずつ広げて44×44pxにする。
  // 入力欄との境目には、ButtonGroup と同じく線を1本だけ引く。押せないときは、アイコンだけを薄くする
  const buttonClass =
    "relative flex w-11 shrink-0 items-center justify-center border-input outline-none enabled:hover:bg-secondary disabled:cursor-not-allowed disabled:*:opacity-50 after:absolute after:inset-x-0 after:-inset-y-px";

  const sides = buttons === "sides";

  // 増減のボタン。WAI-ARIA の Spinbutton パターンのとおり Tab の順に入れない。キーボードでは矢印キーで動かす。
  // 押しても入力欄からフォーカスを奪わず、スマートフォンでキーボードを開かない
  const decrease = (
    <button
      type="button"
      tabIndex={-1}
      aria-label="減らす"
      aria-controls={id}
      disabled={!canDecrease}
      onPointerDown={event => event.preventDefault()}
      onClick={() => stepBy(-1)}
      // 左端に置くとき（sides）は、境目の線を右に引き、hover の面を外側の角に合わせて丸める
      className={cn(buttonClass, sides ? "rounded-s-md border-e" : "border-s")}
    >
      <MinusIcon aria-hidden="true" className="size-4 text-icon" />
    </button>
  );
  const increase = (
    <button
      type="button"
      tabIndex={-1}
      aria-label="増やす"
      aria-controls={id}
      disabled={!canIncrease}
      onPointerDown={event => event.preventDefault()}
      onClick={() => stepBy(1)}
      // 右端のボタンは、hover の面が枠の角からはみ出さないよう、外側の角に合わせて丸める
      className={cn(buttonClass, "rounded-e-md border-s")}
    >
      <PlusIcon aria-hidden="true" className="size-4 text-icon" />
    </button>
  );

  return (
    <div
      className={cn(
        "flex min-h-11 items-stretch rounded-md border border-input bg-background text-foreground has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-ring has-[input:disabled]:cursor-not-allowed has-[input:disabled]:opacity-50 has-[input[aria-invalid=true]]:border-danger-icon",
        // カウンターは、値の幅だけの小さな欄にする。広げたいときは className で幅を渡す
        sides ? "w-fit" : "w-full",
        className,
      )}
    >
      {sides && decrease}
      <input
        ref={inputRef}
        id={id}
        type="text"
        role="spinbutton"
        inputMode={inputMode}
        autoComplete="off"
        value={text}
        disabled={disabled}
        readOnly={readOnly}
        aria-valuenow={current ?? undefined}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuetext={current === null ? undefined : withUnit(format(current, decimals), unit)}
        onChange={event => setText(event.target.value)}
        onBlur={event => {
          commitText();
          onBlur?.(event);
        }}
        onKeyDown={handleKeyDown}
        // カウンターは値を真ん中に寄せる。単位があるときは、値を単位のすぐ前に寄せ、値と単位の組を真ん中に置く
        className={
          !sides
            ? "min-w-0 flex-1 bg-transparent px-4 py-2 text-base tabular-nums outline-none disabled:cursor-not-allowed"
            : unit
              ? "w-12 min-w-0 flex-1 bg-transparent py-2 ps-2 pe-1 text-end text-base tabular-nums outline-none disabled:cursor-not-allowed"
              : "w-16 min-w-0 flex-1 bg-transparent px-2 py-2 text-center text-base tabular-nums outline-none disabled:cursor-not-allowed"
        }
        {...props}
      />
      {/* 単位は見た目だけに出し、読み上げは aria-valuetext で値に続けて読む */}
      {unit && (
        <span aria-hidden="true" className={cn("flex shrink-0 items-center text-base text-muted-foreground", sides ? "pr-2" : "pr-4")}>
          {unit}
        </span>
      )}
      {!sides && decrease}
      {increase}
      {/* フォームでは、区切りと単位を付けない数値を送る */}
      {name && <input type="hidden" name={name} value={current ?? ""} disabled={disabled} />}
    </div>
  );
}
