import type { TextareaHTMLAttributes } from "react";
import { inputClassName } from "../input/inputStyle.js";

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// 枠線、フォーカス、無効、エラーの見た目は Input と同じく inputStyle.ts の multiline の形を使う。
// 高さは field-sizing: content で入力に合わせて伸ばす。対応しないブラウザでは rows（既定は3行）の固定の高さになる
export function Textarea({ rows = 3, className, ...props }: TextareaProps) {
  return (
    <textarea
      rows={rows}
      className={inputClassName("multiline", className)}
      {...props}
    />
  );
}
