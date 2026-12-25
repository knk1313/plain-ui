import type { ReactNode } from "react";
import { cn } from "../../lib/cn.js";

export interface ActionRowProps {
  /** 左に置く見出しや名前。長くても切り詰めず、折り返して全文を見せる。説明の文章は入れない */
  children: ReactNode;
  /** 右に置く操作。Button か LinkButton を1つ以上置く */
  actions: ReactNode;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// 文字と操作を横に並べ、文字が1行に収まらない幅では、操作を文字の下に送る（docs/layout/alignment.md の LAYOUT-034）。
// 文字を縮ませず（shrink-0）、折り返さないときの幅のまま並べようとするので、操作と一緒に入らなければ操作の行が分かれる。
// 分かれた後の文字は、枠の幅（max-w-full）で折り返す。画面の幅ではなく、置いた場所の幅と文字の長さだけで決まる
export function ActionRow({ children, actions, className }: ActionRowProps) {
  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-x-4 gap-y-2", className)}>
      <div className="max-w-full shrink-0 wrap-anywhere">{children}</div>
      <div className="flex max-w-full flex-wrap items-center gap-2">{actions}</div>
    </div>
  );
}
