import { useId } from "react";
import { CircleAlertIcon } from "lucide-react";
import { cn } from "../../lib/cn.js";
import { IconMessage } from "../../lib/icon-message.js";
import { Button } from "../button/Button.js";
import { Skeleton } from "../skeleton/Skeleton.js";

export interface ImageErrorProps {
  /** 失敗した理由と、どうすればよいか。使う側が書く（例：混み合っているため、生成できませんでした。少し待ってから、もう一度生成してください。） */
  message: string;
  /** 「もう一度生成する」のボタンを押したときに呼ぶ。同じ頼みで生成し直す */
  onRetry: () => void;
  /** 失敗した旨の文言。省いたときは「画像を生成できませんでした」。並べて生成するときは「2枚目の画像を生成できませんでした」のようにする */
  label?: string;
  /** 生成する画像と同じ大きさ（aspect-square w-64 など）と外側の配置を渡す（ImageLoader と同じ） */
  className?: string;
}

// 画像の生成に失敗したときに、ImageLoader と同じ場所に、同じ大きさで置く（docs/components/image-error.md）。
// 面と、背景の色の面に載せる並べ方は ImageLoader と同じにし、生成中から失敗に変わっても、配置を崩さない。
// 失敗は、色だけでなく、アイコンと「生成できませんでした」の文でも示す。アイコンと文の並べ方は FieldError、Banner と同じ（lib/icon-message.tsx）。
// 失敗した旨と理由は role="alert" の領域に入れ、出したときに1回だけ読ませる。ボタンは領域の外に置き、
// 並べて生成したときにボタンの名前まで何度も読ませない。ボタンは、失敗した旨の文を aria-describedby で指し、どの画像のやり直しかを伝える
export function ImageError({ message, onRetry, label = "画像を生成できませんでした", className }: ImageErrorProps) {
  const labelId = useId();
  return (
    <div className={cn("relative flex items-center justify-center", className)}>
      <Skeleton className="absolute inset-0" />
      <div className="relative w-full max-w-60 space-y-4 rounded-md bg-background p-4">
        <div role="alert">
          <IconMessage as="div" icon={CircleAlertIcon} iconClassName="text-danger-icon" contentClassName="space-y-1" className="text-foreground">
            <p id={labelId} className="font-medium">
              {label}
            </p>
            <p className="text-muted-foreground">{message}</p>
          </IconMessage>
        </div>
        <Button onClick={onRetry} aria-describedby={labelId}>
          もう一度生成する
        </Button>
      </div>
    </div>
  );
}
