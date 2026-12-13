"use client";

import { useEffect, useRef, useState, type InputHTMLAttributes } from "react";
import { EyeIcon, EyeOffIcon } from "lucide-react";
import { Button } from "../button/Button.js";
import { cn } from "../../lib/cn.js";

type NativeInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "autoComplete" | "className" | "children">;

export interface PasswordInputProps extends NativeInputProps {
  /**
   * パスワードの管理ツールに、どのパスワードかを伝える。ログインは current-password、
   * 登録と再設定は new-password。省けないように必須にする（docs/components/auth-card.md の COMPONENTS-077）
   */
  autoComplete: "current-password" | "new-password";
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// パスワードの入力欄。右端のボタンで、入れた文字の表示と非表示を切り替える。
// ボタンの名前は「パスワードを表示する」のまま変えず、表示しているかは aria-pressed で伝える（切り替えのボタン）。
// 囲んでいる form を送信したら、非表示に戻す。表示したまま送ると、ブラウザが入力の履歴に平文で残すことがあるためである
export function PasswordInput({ autoComplete, className, disabled, ...props }: PasswordInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const form = inputRef.current?.form;
    if (!form) return;
    const hide = () => setVisible(false);
    form.addEventListener("submit", hide);
    return () => form.removeEventListener("submit", hide);
  }, []);

  const Icon = visible ? EyeOffIcon : EyeIcon;

  return (
    <div
      className={cn(
        // 枠は Input と同じ高さ（44px）、角の丸み、枠線にする。フォーカスの輪とエラーの枠線は、中の入力欄の状態で付ける
        "flex min-h-11 w-full items-center gap-2 rounded-md border border-input bg-background pl-4 pr-1 text-foreground has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-ring has-[input:disabled]:cursor-not-allowed has-[input:disabled]:opacity-50 has-[input[aria-invalid=true]]:border-danger-icon",
        className,
      )}
    >
      <input
        ref={inputRef}
        type={visible ? "text" : "password"}
        autoComplete={autoComplete}
        // 表示している間に、先頭の大文字への変換や綴りの直しが入らないようにする
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        disabled={disabled}
        className="min-w-0 flex-1 self-stretch appearance-none bg-transparent py-2 text-base outline-none disabled:cursor-not-allowed"
        {...props}
      />
      {/* 見た目（32px）は枠の内側に収め、押せる範囲は見えない領域で44pxに広げる（SearchField の消すボタンと同じ置き方） */}
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="パスワードを表示する"
        aria-pressed={visible}
        disabled={disabled}
        className="shrink-0"
        onClick={() => setVisible(value => !value)}
      >
        <Icon aria-hidden="true" className="size-4 text-icon" />
      </Button>
    </div>
  );
}
