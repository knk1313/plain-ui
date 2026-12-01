import type { ReactNode } from "react";
import { cn } from "../../lib/cn.js";

// 長いフォームを、見出しで区切って1画面に置くときの、1つのまとまり（docs/form/long-forms.md の「見出しで区切る」）。
// 見た目と見出しだけを持つ。入力の値、確かめ方、送信は、まとまりの外のフォームが持つ。
// 送信のボタンは、フォームの末尾に1つ置き、まとまりごとには置かない（FORM-015）

export type FormSectionLevel = 2 | 3;

// 見出しの大きさは、docs/typography.md のサイズの表の h2 と h3 に合わせる
const headingStyle: Record<FormSectionLevel, string> = {
  2: "text-xl font-semibold leading-normal text-foreground",
  3: "text-lg font-medium leading-normal text-foreground",
};

export interface FormSectionProps {
  /** まとまりの見出し。「基本の情報」「共有の設定」のように、中の項目をまとめる名前を書く */
  title: string;
  /**
   * 見出しの階層。ページの見出しに続けて、内容の構造で選ぶ（A11Y-001、COMPONENTS-047）。
   * ページの h1 の下に置くなら 2、ダイアログ（タイトルが h2）の中や h2 の節の中に置くなら 3。省いたときは 2
   */
  level?: FormSectionLevel;
  /** Field のような入力欄を並べる。項目どうしは M（space-y-4）で離す */
  children: ReactNode;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// まとまりどうしは、親の space-y-8 で離す（docs/spacing/placement.md の「セクションどうしの間」）。
// section には名前を付けない。名前を付けるとランドマーク（region）になり、まとまりの数だけランドマークが増えて、移動の一覧が埋まるため。
// 見出しの一覧から、まとまりへ移れる
export function FormSection({ title, level = 2, children, className }: FormSectionProps) {
  const Heading = level === 3 ? "h3" : "h2";
  return (
    <section className={cn("space-y-4", className)}>
      <Heading className={headingStyle[level]}>{title}</Heading>
      <div className="space-y-4">{children}</div>
    </section>
  );
}
