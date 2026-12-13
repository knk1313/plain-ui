"use client";

import { cloneElement, forwardRef, isValidElement, type AnchorHTMLAttributes, type ReactElement, type ReactNode } from "react";
import { Slot } from "../../lib/slot.js";
import { buttonClassName, trimText, useIconLabelWarning, type ButtonSize, type ButtonVariant } from "../button/buttonStyle.js";

interface LinkButtonBaseProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "children"> {
  /** Button と同じ値。省いたときは secondary。primary は1つの画面やダイアログに1つだけ */
  variant?: ButtonVariant;
  /** Button と同じ値。どの値でも、押せる範囲を44px以上にする。icon のときは aria-label を必ず付ける */
  size?: ButtonSize;
  /** 外側の配置（余白と幅）だけに使う。部品の見た目は上書きしない */
  className?: string;
}

interface LinkButtonAnchorProps extends LinkButtonBaseProps {
  /** 移動先のURL */
  href: string;
  asChild?: false;
  children: ReactNode;
}

interface LinkButtonAsChildProps extends LinkButtonBaseProps {
  /** href は子要素（ルーターのリンク）に渡す */
  href?: never;
  /** 子要素1つに、ボタンの見た目を付ける。ルーターのリンク（Next.js の Link など）に使う */
  asChild: true;
  /** `<a>` を出すリンクの要素を1つだけ渡す */
  children: ReactElement<{ children?: ReactNode }>;
}

export type LinkButtonProps = LinkButtonAnchorProps | LinkButtonAsChildProps;

// ボタンの見た目で、ページを移動するリンク（docs/components/prohibitions.md の「ボタンとリンクを取り違えない」）。
// 見た目のクラスは Button と共有する（components/button/buttonStyle.tsx）
export const LinkButton = forwardRef<HTMLAnchorElement, LinkButtonProps>(function LinkButton(
  { variant = "secondary", size = "md", className, asChild, children, ...props },
  ref,
) {
  useIconLabelWarning("LinkButton", size, props);
  const classes = buttonClassName(variant, size, className);
  if (asChild && isValidElement<{ children?: ReactNode }>(children)) {
    // 子要素の中の文字も、Button と同じく text-trim で包む
    return (
      <Slot ref={ref} className={classes} {...props}>
        {cloneElement(children, undefined, trimText(children.props.children))}
      </Slot>
    );
  }
  return (
    <a ref={ref} className={classes} {...props}>
      {trimText(children as ReactNode)}
    </a>
  );
});
