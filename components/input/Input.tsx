import { forwardRef, type InputHTMLAttributes } from "react";
import { inputClassName } from "./inputStyle.js";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// 枠線、フォーカス、無効、エラーの見た目は inputStyle.ts にまとめてある。
// ref は input の要素に渡す。React 18 でも ref を受け取れるように、forwardRef で包む（LinkButton と同じ形）
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input({ type = "text", className, ...props }, ref) {
  return (
    <input
      ref={ref}
      type={type}
      className={inputClassName("text", className)}
      {...props}
    />
  );
});
