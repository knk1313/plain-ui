import type { InputHTMLAttributes } from "react";
import { cn } from "../../lib/cn.js";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// 入力欄の文字は、画面の密度にかかわらず text-base にする（docs/typography.md）
export function Input({ type = "text", className, ...props }: InputProps) {
  return (
    <input
      type={type}
      className={cn(
        "block min-h-11 w-full rounded-md border border-input bg-background px-4 py-2 text-base text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-danger-icon",
        className,
      )}
      {...props}
    />
  );
}
