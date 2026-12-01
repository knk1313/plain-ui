import type { HTMLAttributes } from "react";
import { cn } from "../../lib/cn.js";
import { Spinner } from "../spinner/Spinner.js";

export interface ComposerLoaderProps extends Omit<HTMLAttributes<HTMLDivElement>, "children" | "role" | "aria-live" | "aria-atomic"> {
  /** 返答を待っている間（文がまだ出ていない間）は true にする。文が出始めたら、生成が終わったら、止めたら、失敗したら false にする */
  pending: boolean;
  /** 進行中の文言。見た目にも読み上げにも、この文言だけを出す。省いたときは「返答を生成しています」 */
  label?: string;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// 返答を待っている間に、メッセージの並びの末尾（返答が出る場所）で、スピナーと文言で進行中を示す。入力欄のそばには置かない（COMPONENTS-083）。
// 外側は、進行中でないときも置いておく role="status"（aria-live="polite"）の領域にする。領域が後から DOM に入ると、
// 読み上げられないことがあるためである。進行中になったら文言を入れ、読み上げでは文言だけを1回伝える。
// 少しずつ増える返答の途中の文と、生成が終わった後の全文は、この部品では読ませない（全文は使う側のメッセージの領域で読む）
export function ComposerLoader({ pending, label = "返答を生成しています", className, ...props }: ComposerLoaderProps) {
  return (
    <div {...props} role="status" aria-live="polite" aria-atomic="true" className={className}>
      {pending && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          {/* スピナーの回転は、動きを減らす設定では止まる（Spinner の決まり） */}
          <Spinner />
          <span className="text-trim">{label}</span>
        </p>
      )}
    </div>
  );
}
