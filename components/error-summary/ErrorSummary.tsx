import type { HTMLAttributes, MouseEvent } from "react";
import { Banner } from "../banner/Banner.js";
import { formatNumber } from "../../lib/number.js";

export interface ErrorSummaryItem {
  /** 入力欄の id。リンクの href になり、押したときにこの id の要素へフォーカスを移す */
  id: string;
  /** 入力欄のラベル（例：タイトル） */
  label: string;
  /** 入力欄の下に出しているのと同じエラーの文言 */
  message: string;
}

export interface ErrorSummaryProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  /**
   * まとめに出すエラー。画面の並びの順に渡す。空のときは何も描かない。
   * 送信したときにエラーが2つ以上あれば作り、直ったものを外す（docs/form/submit-errors.md）
   */
  items: ErrorSummaryItem[];
  /** 件数の文で、何を直すか。質問への答えは「回答」にする。省いたときは「入力」 */
  noun?: "入力" | "回答";
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// 送信したときのエラーのまとめ。件数と、各入力欄へのリンクを、フォームの先頭に Banner の danger で出す。
// danger のバナーは role="alert" を持ち、出たときに読み上げられる（docs/form/submit-errors.md）。
// いつ作るか（送信したときに2つ以上）、どれを外すか（直ったもの）は、使う側が items で決める
export function ErrorSummary({ items, noun = "入力", ...props }: ErrorSummaryProps) {
  if (items.length === 0) return null;

  // URL の # の後ろで画面を切り替えるアプリでも画面が変わらないように、移動を止めて入力欄へフォーカスを移す
  const jump = (id: string) => (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    document.getElementById(id)?.focus();
  };

  return (
    <Banner variant="danger" {...props}>
      <p>{formatNumber(items.length)}件の{noun}を直してください。</p>
      <ul className="space-y-2">
        {items.map(item => (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              className="rounded-sm underline outline-none focus-visible:ring-2 focus-visible:ring-ring"
              onClick={jump(item.id)}
            >
              {item.label}：{item.message}
            </a>
          </li>
        ))}
      </ul>
    </Banner>
  );
}
