"use client";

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
   * 押せなくする。disabled の属性ではなく aria-disabled にし、フォーカスは止まるが、押しても送信しても何もしない。
   * 押せない理由を近くに書き、aria-describedby で結ぶ（docs/interaction/states.md の押せない状態）
   */
  disabled?: boolean;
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
  disabled,
  pending,
  pendingLabel = "処理中",
  className,
  children,
  onClick,
  ...props
}: ButtonProps) {
  useIconLabelWarning("Button", size, props);

  // 押せないときと処理中は、disabled の属性ではなく aria-disabled にする。disabled の属性にすると、
  // フォーカスが止まらず、押したボタンからはフォーカスが外れ、aria-describedby で結んだ押せない理由も読まれない
  // （docs/interaction/states.md の押せない状態）。押す操作と送信だけを止める
  const inactive = Boolean(disabled || pending);
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (inactive) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  };
  const common = {
    ...props,
    type,
    className: buttonClassName(variant, size, className),
    // 押せない状態は disabled と pending だけで決める。後ろに書き、渡された属性で上書きされないようにする
    "aria-disabled": inactive || props["aria-disabled"] || undefined,
    onClick: handleClick,
  };

  // pending を渡さないボタンは、中身をそのまま描く
  if (pending === undefined) {
    return <button {...common}>{trimText(children)}</button>;
  }

  // アイコンだけのボタン（size="icon"・"icon-sm"）は、もともと文字を持たず大きさも変わらないので、
  // 2つの文言を重ねる必要がない。スピナーに差し替えるだけにし、ボタンの大きさを変えない
  // （docs/interaction/states.md の INTERACTION-014）。名前は aria-label のままにし、
  // pendingLabel を渡したときだけ sr-only の文字で読み上げに伝える
  if (size === "icon" || size === "icon-sm") {
    return (
      <button {...common} aria-busy={pending || undefined}>
        {pending ? <Spinner /> : trimText(children)}
        {pending && <span className="sr-only">{pendingLabel}</span>}
      </button>
    );
  }

  return (
    <button {...common} aria-busy={pending || undefined}>
      {/* 文言が変わっても幅を変えないように、2つの文言を重ね、使わないほうを見えなくする（docs/interaction/states.md の INTERACTION-014） */}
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
