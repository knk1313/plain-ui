import type { HTMLAttributes } from "react";
import { cn } from "../../lib/cn.js";

export interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  /** 読み込んだ後と同じ大きさ（h-4 w-48 など）を渡す */
  className?: string;
}

// 読み込み中に、読み込んだ後と同じ配置を保つ面。読み込み中であることは、親の aria-busy で伝える
export function Skeleton({ className, ...props }: SkeletonProps) {
  return <div aria-hidden="true" className={cn("rounded-sm bg-muted", className)} {...props} />;
}
