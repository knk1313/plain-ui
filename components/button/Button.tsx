import type { ButtonHTMLAttributes, MouseEvent } from "react";
import { cn } from "../../lib/cn.js";
import { Spinner } from "../spinner/Spinner.js";
import { buttonClassName, trimText, useIconLabelWarning, type ButtonSize, type ButtonVariant } from "./buttonStyle.js";

export type { ButtonSize, ButtonVariant } from "./buttonStyle.js";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** 省いたときは secondary。primary は1つの画面やダイアログに1つだけ */
  variant?: ButtonVariant;
  /** どの値でも、押せる範囲を44px以上にする。icon のときは aria-label を必ず付ける */
  size?: ButtonSize;
  /**
   * 押した後の処理中であることを示す。true の間は、スピナーと pendingLabel を出し、押しても何もしない。
   * 処理を持つボタンには、処理していない間も false を渡す（渡すと、2つの文言の長いほうで幅を保つ）
   */
  pending?: boolean;
  /** 処理中に出す文言。省いたときは「処理中」。「保存中」のように、何をしているかを書く */
  pendingLabel?: string;
  /** 外側の配置（余白と幅）だけに使う。部品の見た目は上書きしない */
  className?: string;
}

export function Button({
  variant = "secondary",
  size = "md",
  type = "button",
  pending,
  pendingLabel = "処理中",
  className,
  children,
  onClick,
  ...props
}: ButtonProps) {
  useIconLabelWarning("Button", size, props);

  // pending を渡さないボタンは、これまでどおり中身をそのまま描く
  if (pending === undefined) {
    return (
      <button type={type} className={buttonClassName(variant, size, className)} onClick={onClick} {...props}>
        {trimText(children)}
      </button>
    );
  }

  // 処理中は disabled にせず aria-disabled にする。disabled にすると、押したボタンからフォーカスが外れ、
  // キーボードと読み上げの位置が画面の先頭に飛ぶ（docs/interaction.md の INTERACTION-003）。押す操作と送信だけを止める
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (pending) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  };

  return (
    <button
      type={type}
      className={cn(buttonClassName(variant, size, className), "aria-disabled:cursor-not-allowed aria-disabled:opacity-50")}
      {...props}
      // 処理中の状態は pending だけで決める。後ろに書き、渡された属性で上書きされないようにする
      aria-disabled={pending || props["aria-disabled"] || undefined}
      aria-busy={pending || undefined}
      onClick={handleClick}
    >
      {/* 文言が変わっても幅を変えないように、2つの文言を重ね、使わないほうを見えなくする（docs/interaction.md の INTERACTION-014） */}
      <span className="grid">
        <span
          className={cn("col-start-1 row-start-1 flex items-center justify-center gap-2", pending && "invisible")}
          aria-hidden={pending || undefined}
        >
          {trimText(children)}
        </span>
        <span
          className={cn("col-start-1 row-start-1 flex items-center justify-center gap-2", !pending && "invisible")}
          aria-hidden={!pending || undefined}
        >
          <Spinner />
          <span className="text-trim">{pendingLabel}</span>
        </span>
      </span>
    </button>
  );
}
