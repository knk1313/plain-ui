import { Children, useEffect, type ButtonHTMLAttributes, type ReactNode } from "react";
import { cn } from "../../lib/cn.js";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "muted" | "danger";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** 省いたときは secondary。primary は1つの画面やダイアログに1つだけ */
  variant?: ButtonVariant;
  /** どの値でも、押せる範囲を44px以上にする。icon のときは aria-label を必ず付ける */
  size?: ButtonSize;
  /** 外側の配置（余白と幅）だけに使う。部品の見た目は上書きしない */
  className?: string;
}

// Tailwind がクラスを読み取れるように、クラス名は組み立てずにそのまま書く
const variants: Record<ButtonVariant, string> = {
  primary: "bg-primary text-primary-foreground hover:bg-primary/90",
  secondary: "bg-secondary text-secondary-foreground hover:bg-muted",
  ghost: "text-foreground hover:bg-secondary",
  // 表の見出しのような補助的な操作は、ghost と同じ面に muted-foreground の文字で描く
  muted: "text-muted-foreground hover:bg-secondary",
  // 破壊的な操作は、secondary の面に danger-text の文字で描く
  danger: "bg-secondary text-danger-text hover:bg-muted",
};

// 見た目の高さ：sm 32px、md 44px、lg 48px。sm も押せる範囲は44pxにするため、
// 見えない ::after を上下に6pxずつ広げる（docs/layout.md の押せる範囲）
const sizes: Record<ButtonSize, string> = {
  sm: "relative h-8 px-2 text-sm after:absolute after:inset-x-0 after:-inset-y-1.5",
  md: "min-h-11 px-4 py-2 text-sm",
  lg: "min-h-12 px-6 text-base",
  icon: "size-11",
};

// アイコンと並べる文字の箱を字の高さに切り詰める（docs/layout.md の並びの揃え）
function trimText(children: ReactNode): ReactNode {
  return Children.map(children, child =>
    typeof child === "string" || typeof child === "number" ? <span className="text-trim">{child}</span> : child,
  );
}

export function Button({ variant = "secondary", size = "md", type = "button", className, children, ...props }: ButtonProps) {
  const unlabeledIcon = size === "icon" && !props["aria-label"] && !props["aria-labelledby"];
  // 描くたびではなく、名前のないアイコンだけのボタンになったときに1回だけ知らせる
  useEffect(() => {
    if (unlabeledIcon) console.warn("Button: size=\"icon\" のボタンには aria-label を付ける");
  }, [unlabeledIcon]);
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {trimText(children)}
    </button>
  );
}
