"use client";

import { useEffect, useRef, type ChangeEvent, type InputHTMLAttributes, type ReactNode } from "react";
import { CheckIcon, MinusIcon } from "lucide-react";
import { cn } from "../../lib/cn.js";
import { inputSurface } from "../input/inputStyle.js";

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "children"> {
  /** ラベルの文字。1行に収まる短い文言にする。省くときは aria-label で名前を付ける（表の行の選択など） */
  children?: ReactNode;
  /** 一部だけ選んだ状態。一覧の「すべて選ぶ」で、選んだ行が一部だけのときに使う。押しても props の値のままなので、使う側が onChange で選んだ行と一緒に変える */
  indeterminate?: boolean;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// 見た目の箱（20px）の上に、ネイティブの <input type="checkbox"> を44×44pxの透明な領域として中央に重ね、押せる範囲を箱の外まで広げる。
// 押せる範囲は見えない領域なので、並びの大きさは見た目の箱のまま変わらず、表の行に置いても行が高くならない（Button の sm と同じ形、#87）。
// 状態（checked、indeterminate、フォーカス、aria-invalid）は peer で受け取る。押せない状態は、外側の has-disabled で全体を薄くする
export function Checkbox({ children, indeterminate = false, className, onChange, ...props }: CheckboxProps) {
  const ref = useRef<HTMLInputElement>(null);
  // indeterminate は属性ではなく、DOMのプロパティでしか付けられない。描くたびに props に合わせる
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  });
  // 押すとブラウザが indeterminate を外す。使う側が値を変えず、描き直さなかったときも、props の値に戻す
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    onChange?.(event);
    event.currentTarget.indeterminate = indeterminate;
  };
  const unlabeled = children == null && !props["aria-label"] && !props["aria-labelledby"];
  // 描くたびではなく、名前のないチェックボックスになったときに1回だけ知らせる
  useEffect(() => {
    if (unlabeled) console.warn("Checkbox: ラベルの文字を children で渡すか、aria-label を付ける");
  }, [unlabeled]);

  const box = (
    // 枠は見た目の箱と同じ20px。ラベルの文字と組み合わせるときも同じ枠にし、文字の1行目の高さの枠（h-lh）の中央に置く
    <span className={cn("relative flex size-5 shrink-0 items-center justify-center", children == null && cn("has-disabled:opacity-50", className))}>
      <input
        ref={ref}
        type="checkbox"
        onChange={handleChange}
        // 箱の外へ上下左右に12pxずつ広げ、44×44pxにする
        className="peer absolute -inset-3 m-0 cursor-pointer appearance-none outline-none disabled:cursor-not-allowed"
        {...props}
      />
      <span
        aria-hidden="true"
        // 枠線と面は入力欄と同じ（inputStyle.ts）。状態は隣の input から peer で読むので、フォーカスとエラーのクラスはここに書く
        className={cn(
          "pointer-events-none size-5 rounded-sm peer-checked:border-primary peer-checked:bg-primary peer-indeterminate:border-primary peer-indeterminate:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-[:not(:checked):not(:indeterminate)[aria-invalid=true]]:border-danger-icon",
          inputSurface,
        )}
      />
      {/* 一部だけ選んだ状態では、チェックの代わりに横線を出す */}
      {indeterminate ? (
        <MinusIcon aria-hidden="true" className="pointer-events-none absolute inset-0 m-auto hidden size-4 text-primary-icon peer-indeterminate:block" />
      ) : (
        <CheckIcon aria-hidden="true" className="pointer-events-none absolute inset-0 m-auto hidden size-4 text-primary-icon peer-checked:block" />
      )}
    </span>
  );

  if (children == null) return box;
  // Radio と同じ形にする。ラベルの文字が折り返しても、箱を文字の1行目に揃える（docs/layout/alignment.md の並びの揃え）。
  // 箱は1行目の高さの枠（h-lh）の中央に置き、箱と文字の組を44pxの行の中央に置く。1行のときは、箱も文字も44pxの行の中央に来る。
  // 文字を押しても切り替わり、行の高さ（44px以上）の分だけ押せる。箱の左の押せる範囲は、見えない領域で label の外に12pxはみ出す
  return (
    <label
      className={cn(
        "flex min-h-11 w-fit cursor-pointer items-center text-sm leading-tight text-foreground has-disabled:cursor-not-allowed has-disabled:opacity-50",
        className,
      )}
    >
      <span className="flex items-start gap-2">
        <span className="flex h-lh shrink-0 items-center">{box}</span>
        <span>{children}</span>
      </span>
    </label>
  );
}
