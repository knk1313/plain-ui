import { useEffect, useRef, type ChangeEvent, type InputHTMLAttributes, type ReactNode } from "react";
import { CheckIcon, MinusIcon } from "lucide-react";
import { cn } from "../../lib/cn.js";

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "children"> {
  /** ラベルの文字。1行に収まる短い文言にする。省くときは aria-label で名前を付ける（表の行の選択など） */
  children?: ReactNode;
  /** 一部だけ選んだ状態。一覧の「すべて選ぶ」で、選んだ行が一部だけのときに使う。押しても props の値のままなので、使う側が onChange で選んだ行と一緒に変える */
  indeterminate?: boolean;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// ネイティブの <input type="checkbox"> を、押せる範囲（44×44px）いっぱいに透明で広げ、見た目の箱（20px）とチェックの印を後ろの兄弟に描く。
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
    <span className={cn("relative inline-flex size-11 shrink-0 items-center justify-center", children == null && "has-disabled:opacity-50", children == null && className)}>
      <input
        ref={ref}
        type="checkbox"
        onChange={handleChange}
        className="peer absolute inset-0 m-0 cursor-pointer appearance-none outline-none disabled:cursor-not-allowed"
        {...props}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none size-5 rounded-sm border border-input bg-background peer-checked:border-primary peer-checked:bg-primary peer-indeterminate:border-primary peer-indeterminate:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-[:not(:checked):not(:indeterminate)[aria-invalid=true]]:border-danger-icon"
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
  // ラベルの文字は、押せる範囲と同じ44pxの行の中央に置く（docs/layout.md の並びの揃え）。文字を押しても切り替わる
  return (
    <label className={cn("flex w-fit cursor-pointer items-start has-disabled:cursor-not-allowed has-disabled:opacity-50", className)}>
      {box}
      <span className="flex min-h-11 items-center text-sm leading-tight text-foreground">
        <span className="text-trim">{children}</span>
      </span>
    </label>
  );
}
