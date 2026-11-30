import type { HTMLAttributes } from "react";
import { cn } from "../../lib/cn.js";

export type SeparatorOrientation = "horizontal" | "vertical";

export interface SeparatorProps extends HTMLAttributes<HTMLHRElement> {
  /** 線の向き。省いたときは horizontal（横の線）。vertical は、横に並べる flex の行の中に置く */
  orientation?: SeparatorOrientation;
  /**
   * 省いたときは true で、見た目だけの線として読み上げから外す。
   * 前後のまとまりの区切りを読み上げにも伝えるときだけ false にし、role="separator" として伝える
   */
  decorative?: boolean;
  /** 外側の配置（余白）だけに使う */
  className?: string;
}

// Tailwind がクラスを読み取れるように、クラス名は組み立てずにそのまま書く。
// hr は preflight で height: 0 になるので、縦の線は h-auto にしてから、行の高さに伸ばす
const orientations: Record<SeparatorOrientation, string> = {
  horizontal: "border-t",
  vertical: "h-auto self-stretch border-t-0 border-l",
};

// 区切り線。ネイティブの hr で描き、色は border のトークン（tokens.css の既定の枠線の色）にする
export function Separator({ orientation = "horizontal", decorative = true, className, ...props }: SeparatorProps) {
  return (
    <hr
      // 飾りの線は読み上げから外す。意味のある区切りは、hr の暗黙の role="separator" で伝え、縦のときだけ向きを添える
      aria-hidden={decorative ? true : undefined}
      aria-orientation={!decorative && orientation === "vertical" ? "vertical" : undefined}
      className={cn("shrink-0", orientations[orientation], className)}
      {...props}
    />
  );
}
