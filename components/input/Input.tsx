import type { InputHTMLAttributes } from "react";
import { inputClassName } from "./inputStyle.js";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// 枠線、フォーカス、無効、エラーの見た目は inputStyle.ts にまとめてある
export function Input({ type = "text", className, ...props }: InputProps) {
  return (
    <input
      type={type}
      className={inputClassName("text", className)}
      {...props}
    />
  );
}
