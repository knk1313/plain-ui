import { Children, useEffect, type ReactNode } from "react";
import { cn } from "../../lib/cn.js";

// Button と LinkButton が共有する見た目。クラスはここだけに書き、2か所に写さない（#50）。
// components/index.ts からは書き出さない（部品の内部で使う）

export type ButtonVariant = "primary" | "secondary" | "ghost" | "muted" | "danger";
export type ButtonSize = "sm" | "md" | "lg" | "icon" | "icon-sm";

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
// 見えない ::after を上下に6pxずつ広げる（docs/layout/hit-area.md の押せる範囲）。
// icon-sm は、入力欄の中のような44pxの見た目が収まらない場所に置くアイコンだけのボタン。
// 見た目を32px四方にし、::after を上下左右に6pxずつ広げて44×44pxにする
const sizes: Record<ButtonSize, string> = {
  sm: "relative h-8 px-2 text-sm after:absolute after:inset-x-0 after:-inset-y-1.5",
  md: "min-h-11 px-4 py-2 text-sm",
  lg: "min-h-12 px-6 text-base",
  icon: "size-11",
  "icon-sm": "relative size-8 after:absolute after:-inset-1.5",
};

// ボタンの見た目のクラスを返す。className は外側の配置（余白と幅）だけに使う。
// 押せないボタン（aria-disabled）にもフォーカスは止まる。全体を薄くすると、フォーカスの輪が同じ灰色の面に溶けるので、輪と面の間を2px空ける
export function buttonClassName(variant: ButtonVariant, size: ButtonSize, className?: string): string {
  return cn(
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:focus-visible:ring-offset-2 aria-disabled:focus-visible:ring-offset-background",
    variants[variant],
    sizes[size],
    className,
  );
}

// アイコンと並べる文字の箱を字の高さに切り詰める（docs/layout/alignment.md の並びの揃え）
export function trimText(children: ReactNode): ReactNode {
  return Children.map(children, child =>
    typeof child === "string" || typeof child === "number" ? <span className="text-trim">{child}</span> : child,
  );
}

// 名前のないアイコンだけのボタンになったときに、描くたびではなく1回だけ知らせる
export function useIconLabelWarning(component: string, size: ButtonSize, props: { "aria-label"?: string; "aria-labelledby"?: string }) {
  const unlabeledIcon = (size === "icon" || size === "icon-sm") && !props["aria-label"] && !props["aria-labelledby"];
  useEffect(() => {
    if (unlabeledIcon) console.warn(`${component}: size="${size}" の${component === "Button" ? "ボタン" : "リンク"}には aria-label を付ける`);
  }, [component, unlabeledIcon]);
}
