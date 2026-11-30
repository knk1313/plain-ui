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
      <span className="flex h-lh items-center">
        <CircleAlertIcon aria-hidden="true" className="size-4 text-danger-icon" />
      </span>
      <span>{children}</span>
    </p>
  );
}
