import type { HTMLAttributes, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "./cn.js";

// アイコンと、エラーや知らせの文を横に並べる行（FieldError、Banner、ComposerAttachments の添付ごとのエラー、
// 見本のチャットの送れなかったメッセージと送れない理由）。並べ方はここだけに書き、部品ごとに写さない（#116）。
// buttonStyle.tsx と同じく、components/index.ts からは書き出さない（部品の内部と見本のページで使う）。
//
// 並べ方は FieldError の形にそろえる：
// - アイコン（size-4）は、幅20px（w-5）、高さ1行（h-lh）の枠に入れ、左に寄せる。チェックボックスの箱と同じ幅なので、
//   入力欄の下でもチェックボックスの下でも、文の書き出しの位置がそろう
// - 枠の高さを1行にして、アイコンを文の1行目の中央に揃える（docs/layout/alignment.md の並びの揃え）
// - アイコンと文の間は gap-2（8px）
// - 文字は text-sm、行の高さは leading-relaxed。色は使う側が className で決める
//
// 書体の上下の余白による1pxのずれは、ここでは直さない

export interface IconMessageProps extends HTMLAttributes<HTMLElement> {
  /** 文の前に置くアイコン（lucide-react） */
  icon: LucideIcon;
  /** アイコンの色のクラス（text-danger-icon など） */
  iconClassName: string;
  /** 外側の要素。1つの文なら p、段落をいくつも入れるなら div */
  as?: "p" | "div";
  /** 文を包む要素のクラス（段落の間を空ける space-y-4 など） */
  contentClassName?: string;
  /** 外側の色、余白、面のクラス。並べ方（flex、gap、文字の大きさ）はここで決めるので渡さない */
  className?: string;
  children: ReactNode;
}

export function IconMessage({ icon: Icon, iconClassName, as: Tag = "p", contentClassName, className, children, ...props }: IconMessageProps) {
  // p の中には div を置けないので、文を包む要素は外側に合わせる
  const Content = Tag === "p" ? "span" : "div";
  return (
    <Tag className={cn("flex items-start gap-2 text-sm leading-relaxed", className)} {...props}>
      <span className="flex h-lh w-5 shrink-0 items-center justify-start">
        <Icon aria-hidden="true" className={cn("size-4", iconClassName)} />
      </span>
      <Content className={contentClassName}>{children}</Content>
    </Tag>
  );
}
