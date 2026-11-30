import { LoaderCircleIcon } from "lucide-react";
import { cn } from "../../lib/cn.js";

export interface SpinnerProps {
  /** 大きさ（size-4 など）と外側の配置だけに使う */
  className?: string;
}

// 処理中を示す。文言と一緒に出すので、スピナー自体は読み上げない。動きを減らす設定では回さない
export function Spinner({ className }: SpinnerProps) {
  return <LoaderCircleIcon aria-hidden="true" className={cn("size-4 animate-spin motion-reduce:animate-none", className)} />;
}
