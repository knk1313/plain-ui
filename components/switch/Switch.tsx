"use client";

import { useEffect, useRef, type ButtonHTMLAttributes, type MouseEvent } from "react";
import { cn } from "../../lib/cn.js";

export interface SwitchProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onChange" | "role" | "aria-checked" | "children"> {
  /** オンか。状態は使う側で持つ */
  checked: boolean;
  /** 押したときに、切り替えた後の値で呼ぶ。押した時点で設定に反映する */
  onChange: (checked: boolean) => void;
  /** 外側の配置（余白）だけに使う。部品の見た目は上書きしない */
  className?: string;
}

// WAI-ARIA の Switch パターン。押した時点で反映する設定に使い、フォームで送る入力にはしない。
// 見た目は aria-checked から決める（aria-checked: と group-aria-checked: のクラス）。
// 溝は 44×24px。押せる範囲は、見えない ::after を上下に広げて 44×44px にする（docs/layout/hit-area.md の押せる範囲）。
// 溝の色だけでなく、つまみの位置と色でもオンとオフを示す
export function Switch({ checked, onChange, type = "button", className, onClick, ...props }: SwitchProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const named = Boolean(props["aria-label"] || props["aria-labelledby"]);
  // 描くたびではなく、名前のないスイッチになったときに1回だけ知らせる。<label htmlFor> は描いた後でないと分からない
  useEffect(() => {
    if (!named && !ref.current?.labels?.length) console.warn("Switch: <Label htmlFor> か aria-label で名前を付ける");
  }, [named]);
  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    onClick?.(event);
    if (!event.defaultPrevented) onChange(!checked);
  }
  return (
    <button
      ref={ref}
      type={type}
      {...props}
      role="switch"
      aria-checked={checked}
      onClick={handleClick}
      className={cn(
        "group relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border-2 border-transparent bg-input outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 aria-checked:bg-primary after:absolute after:-inset-x-0.5 after:-inset-y-3",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="block size-5 rounded-full bg-background transition-transform duration-150 motion-reduce:transition-none group-aria-checked:translate-x-5 group-aria-checked:bg-primary-icon"
      />
    </button>
  );
}
