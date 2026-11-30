import type { HTMLAttributes } from "react";
import { CircleAlertIcon } from "lucide-react";
import { cn } from "../../lib/cn.js";

export interface FieldErrorProps extends HTMLAttributes<HTMLParagraphElement> {
  /** 入力欄の aria-describedby から指すための id */
  id: string;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// 入力のエラーは、入力欄のすぐ下に、どう直せばよいかを書く。色だけでなくアイコンでも示す
export function FieldError({ className, children, ...props }: FieldErrorProps) {
  return (
    <p className={cn("flex items-start gap-2 text-sm leading-relaxed text-danger-text", className)} {...props}>
      {/* アイコンは、チェックボックスの箱と同じ幅20pxの枠の中央に置く。箱の下に出したとき、アイコンの中央が箱の中央に、文の書き出しがラベルの書き出しに揃う */}
      <span className="flex h-lh w-5 shrink-0 items-center justify-center">
        <CircleAlertIcon aria-hidden="true" className="size-4 text-danger-icon" />
      </span>
      <span>{children}</span>
    </p>
  );
}
