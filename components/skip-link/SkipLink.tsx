import type { AnchorHTMLAttributes } from "react";
import { cn } from "../../lib/cn.js";

export interface SkipLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "children"> {
  /** 移動先の本文の領域（`main`）の id を、`#` を付けて渡す（例：`#main`） */
  href: `#${string}`;
  /** 外側の配置だけに使う。部品の見た目は上書きしない */
  className?: string;
}

// ページの先頭に置く「本文へ移動」のリンク。ふだんは見えず、フォーカスしたときだけ左上に出る。
// 置く場所と、移動先の main の id は、使う側のレイアウトで決める（docs/a11y.md の「ページの構造」）。
// focus:not-sr-only は位置、余白、幅を打ち消すので、それと重なる性質のクラスには focus: を付ける。
// 付けないと、フォーカスしたときに not-sr-only の値が効いてしまう。
// 重なり順は、固定のヘッダー（z-10）より手前に出すため z-50 にする（docs/layout/surface.md の重なり順の表）
export function SkipLink({ href, className, ...props }: SkipLinkProps) {
  return (
    <a
      href={href}
      className={cn(
        "sr-only rounded-md bg-popover text-sm font-medium text-popover-foreground shadow-md outline-none focus-visible:ring-2 focus-visible:ring-ring",
        "focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:inline-flex focus:min-h-11 focus:items-center focus:whitespace-nowrap focus:px-4 focus:py-2",
        className,
      )}
      {...props}
    >
      本文へ移動
    </a>
  );
}
