import type { TextareaHTMLAttributes } from "react";
import { cn } from "../../lib/cn.js";

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// 枠線、フォーカス、無効、エラーの見た目は Input にそろえる。文字は text-base（docs/typography.md）、複数行なので leading-relaxed にする
// 高さは field-sizing: content で入力に合わせて伸ばし、max-h-60 を超えたら中をスクロールする。
// 対応しないブラウザでは rows（既定は3行）の固定の高さになる。min-h-24 は、3行と上下の余白と枠線を足した96pxにそろえる
export function Textarea({ rows = 3, className, ...props }: TextareaProps) {
  return (
    <textarea
      rows={rows}
      className={cn(
        "block min-h-24 max-h-60 w-full resize-y field-sizing-content rounded-md border border-input bg-background px-4 py-2 text-base leading-relaxed text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-danger-icon",
        className,
      )}
      {...props}
    />
  );
}
