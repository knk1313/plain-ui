import type { HTMLAttributes } from "react";
import { cn } from "../../lib/cn.js";
import type { StatusVariant } from "../../lib/variant.js";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  /** 状態の色のくくり。目的にまだ届いていない状態（下書きなど）は inactive にする */
  variant?: StatusVariant;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

const variants: Record<StatusVariant, string> = {
  interactive: "bg-interactive-surface text-interactive-surface-foreground",
  danger: "bg-danger-surface text-danger-surface-foreground",
  success: "bg-success-surface text-success-surface-foreground",
  warning: "bg-warning-surface text-warning-surface-foreground",
  info: "bg-info-surface text-info-surface-foreground",
  inactive: "bg-inactive-surface text-inactive-surface-foreground",
  // 状態を示さないときに使う
  neutral: "bg-muted text-muted-foreground",
};

export function Badge({ variant = "neutral", className, ...props }: BadgeProps) {
  return (
    <span
      className={cn("inline-flex items-center whitespace-nowrap rounded-sm px-2 py-1 text-xs leading-none", variants[variant], className)}
      {...props}
    />
  );
}
