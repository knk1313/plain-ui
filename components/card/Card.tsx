import type { HTMLAttributes } from "react";
import { cn } from "../../lib/cn.js";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// 関連する情報や操作を1つにまとめる面。手前に重ならないので影は付けない
export function Card({ className, ...props }: CardProps) {
  return <div className={cn("rounded-lg border bg-card p-4 text-card-foreground", className)} {...props} />;
}
