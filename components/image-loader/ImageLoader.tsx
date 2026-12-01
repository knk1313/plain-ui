import { cn } from "../../lib/cn.js";
import { Progress } from "../progress/Progress.js";
import { Skeleton } from "../skeleton/Skeleton.js";

export interface ImageLoaderProps {
  /** 進んだ割合（0〜100）。まだ分からない間は省き、値なしのプログレスにする */
  progress?: number;
  /** 進行中の文言。プログレスの名前にもなる。省いたときは「画像を生成しています」 */
  label?: string;
  /** 生成する画像と同じ大きさ（aspect-square w-64 など）と外側の配置を渡す（Skeleton と同じ） */
  className?: string;
}

// 生成中の画像の場所に置き、生成した後の画像と同じ大きさの Skeleton の上に、進んだ割合と文言を重ねる（docs/components/image-loader.md）。
// 進み具合は Progress（role="progressbar"）で示す。値なしの明滅と、ほかの動きは、動きを減らす設定では止まる（Progress の決まり）。
// Skeleton は自分では動かさない（docs/interaction/motion.md の「動き」の例外は、値なしのプログレスとスピナーだけ）
export function ImageLoader({ progress, label = "画像を生成しています", className }: ImageLoaderProps) {
  return (
    <div className={cn("relative flex items-center justify-center", className)}>
      <Skeleton className="absolute inset-0" />
      {/* 溝の bg-muted を Skeleton の面と見分けるため、文言と棒は、背景の色の面に載せる */}
      <div className="relative w-full max-w-60 space-y-2 rounded-md bg-background p-4">
        {/* 文言は、棒の名前（aria-label）と同じことを言うので、読み上げからは外す */}
        <p aria-hidden="true" className="text-sm leading-tight text-foreground">
          {label}
        </p>
        <Progress aria-label={label} value={progress} max={100} showValue />
      </div>
    </div>
  );
}
