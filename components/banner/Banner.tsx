import type { HTMLAttributes } from "react";
import { CircleAlertIcon, CircleCheckIcon, InfoIcon, TriangleAlertIcon, type LucideIcon } from "lucide-react";
import { cn } from "../../lib/cn.js";
import type { StatusVariant } from "../../lib/variant.js";

export interface BannerProps extends HTMLAttributes<HTMLDivElement> {
  /** 状態の色のくくり */
  variant?: StatusVariant;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

const surfaces: Record<StatusVariant, string> = {
  interactive: "bg-interactive-surface text-interactive-surface-foreground",
  danger: "bg-danger-surface text-danger-surface-foreground",
  success: "bg-success-surface text-success-surface-foreground",
  warning: "bg-warning-surface text-warning-surface-foreground",
  info: "bg-info-surface text-info-surface-foreground",
  inactive: "bg-inactive-surface text-inactive-surface-foreground",
  neutral: "bg-muted text-foreground",
};

const iconColors: Record<StatusVariant, string> = {
  interactive: "text-interactive-surface-icon",
  danger: "text-danger-surface-icon",
  success: "text-success-surface-icon",
  warning: "text-warning-surface-icon",
  info: "text-info-surface-icon",
  inactive: "text-inactive-surface-icon",
  neutral: "text-icon",
};

const icons: Record<StatusVariant, LucideIcon> = {
  interactive: InfoIcon,
  danger: CircleAlertIcon,
  success: CircleCheckIcon,
  warning: TriangleAlertIcon,
  info: InfoIcon,
  inactive: InfoIcon,
  neutral: InfoIcon,
};

// 画面や区画に関わる注意、エラー、お知らせを、その文脈の中で伝える。色だけでなくアイコンでも示す
export function Banner({ variant = "info", className, children, ...props }: BannerProps) {
  const Icon = icons[variant];
  return (
    <div
      role={variant === "danger" ? "alert" : "status"}
      className={cn("flex items-start gap-2 rounded-md p-4 text-sm leading-relaxed", surfaces[variant], className)}
      {...props}
    >
      {/* 複数行の文章の1行目に揃える（docs/layout/alignment.md の並びの揃え） */}
      <span className="flex h-lh items-center">
        <Icon aria-hidden="true" className={cn("size-4", iconColors[variant])} />
      </span>
      <div className="space-y-4">{children}</div>
    </div>
  );
}
