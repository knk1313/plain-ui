import type { LabelHTMLAttributes } from "react";
import { cn } from "../../lib/cn.js";

export interface LabelProps extends LabelHTMLAttributes<HTMLLabelElement> {
  /** 必須の項目。記号ではなく、ラベルの後ろに「（必須）」と書いて示す */
  required?: boolean;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

export function Label({ required, className, children, ...props }: LabelProps) {
  return (
    <label className={cn("block text-sm font-medium leading-tight text-foreground", className)} {...props}>
      {children}
      {required && <span className="font-normal text-muted-foreground">（必須）</span>}
    </label>
  );
}
