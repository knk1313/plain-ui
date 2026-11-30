import type { ButtonHTMLAttributes } from "react";
import { buttonClassName, trimText, useIconLabelWarning, type ButtonSize, type ButtonVariant } from "./buttonStyle.js";

export type { ButtonSize, ButtonVariant } from "./buttonStyle.js";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** 省いたときは secondary。primary は1つの画面やダイアログに1つだけ */
  variant?: ButtonVariant;
  /** どの値でも、押せる範囲を44px以上にする。icon のときは aria-label を必ず付ける */
  size?: ButtonSize;
  /** 外側の配置（余白と幅）だけに使う。部品の見た目は上書きしない */
  className?: string;
}

export function Button({ variant = "secondary", size = "md", type = "button", className, children, ...props }: ButtonProps) {
  useIconLabelWarning("Button", size, props);
  return (
    <button type={type} className={buttonClassName(variant, size, className)} {...props}>
      {trimText(children)}
    </button>
  );
}
