import type { InputHTMLAttributes } from "react";
import { cn } from "../../lib/cn.js";

export interface TimeFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// 時と分の入力は、ネイティブの type="time" に任せる（docs/components/time-field.md）。
// 時と分の欄の移動、矢印キーでの増減、時刻を選ぶ一覧、min・max・step の検証はブラウザが受け持つ。
// 枠線、フォーカス、無効、エラーの見た目は Input にそろえる。時計のアイコンの色は、tokens.css の color-scheme でモードに合わせる。
// iOS の Safari は値を中央に寄せるため、Input と同じく左に寄せる
export function TimeField({ className, ...props }: TimeFieldProps) {
  return (
    <input
      type="time"
      className={cn(
        "block min-h-11 w-full rounded-md border border-input bg-background px-4 py-2 text-base text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-danger-icon [&::-webkit-date-and-time-value]:text-left",
        className,
      )}
      {...props}
    />
  );
}
