import type { ReactNode } from "react";
import { Card } from "../card/Card.js";
import { cn } from "../../lib/cn.js";

export interface AuthCardProps {
  /** 画面の見出し（h1）。「ログイン」のように、その画面でする操作を書く */
  title: string;
  /** 見出しの下に出す補足。「登録したメールアドレスに、再設定のリンクを送ります。」のように、見出しから分からないことだけを書く */
  description?: ReactNode;
  /** 入力欄と送信のボタンを並べた form。入力欄は Field で組む */
  children: ReactNode;
  /** カードの末尾に出す補足のリンク。「パスワードを忘れた場合は、パスワードを再設定してください。」のような、TextLink を含む文を p で渡す */
  footer?: ReactNode;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// ログイン、登録、パスワードの再設定、確認のコードの画面のカード。
// 枠、見出し、補足、補足のリンクの並びだけを持ち、入力欄の組み合わせと送信の処理は使う側が children で組む（docs/components/auth-card.md）。
// 認証の画面では、このカードが画面の主な内容なので、見出しを h1 にする（docs/a11y.md）
export function AuthCard({ title, description, children, footer, className }: AuthCardProps) {
  return (
    <Card className={cn("w-full max-w-md space-y-6", className)}>
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold leading-normal">{title}</h1>
        {description && <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>}
      </div>
      {children}
      {footer && <div className="space-y-2 text-sm leading-relaxed">{footer}</div>}
    </Card>
  );
}
