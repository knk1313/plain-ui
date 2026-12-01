import { cloneElement, forwardRef, isValidElement, type AnchorHTMLAttributes, type ReactElement, type ReactNode } from "react";
import { ExternalLinkIcon } from "lucide-react";
import { cn } from "../../lib/cn.js";
import { Slot } from "../../lib/slot.js";

interface TextLinkBaseProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "children" | "target" | "rel"> {
  /** 外部のサイトへのリンク。新しいタブで開き、印のアイコンと、読み上げ用の「（新しいタブで開く）」を付ける */
  external?: boolean;
  /** 外側の配置（余白と幅）だけに使う。部品の見た目は上書きしない */
  className?: string;
}

interface TextLinkAnchorProps extends TextLinkBaseProps {
  /** 移動先のURL */
  href: string;
  asChild?: false;
  /** リンク先が分かる文言。「こちら」にしない */
  children: ReactNode;
}

interface TextLinkAsChildProps extends TextLinkBaseProps {
  /** href は子要素（ルーターのリンク）に渡す */
  href?: never;
  /** 子要素1つに、本文の中のリンクの見た目を付ける。ルーターのリンク（Next.js の Link など）に使う */
  asChild: true;
  /** `<a>` を出すリンクの要素を1つだけ渡す */
  children: ReactElement<{ children?: ReactNode }>;
}

export type TextLinkProps = TextLinkAnchorProps | TextLinkAsChildProps;

// 本文の中の文字のリンク。interactive の色、常に下線、訪問済みの色を付ける（docs/color/state.md の COLOR-003）。
// 文の中で使うので、文字の大きさは周りの本文に合わせ、押せる範囲を44pxに広げない（docs/layout/hit-area.md の押せる範囲は単独で押す要素の決まり）
const linkClasses =
  "rounded-sm text-interactive-text underline visited:text-interactive-visited outline-none focus-visible:ring-2 focus-visible:ring-ring";

function decorate(children: ReactNode, external: boolean | undefined): ReactNode {
  if (!external) return children;
  return (
    <>
      {children}
      {/* 周りの文字の大きさに合わせる。text-base で size-5 と同じ20px（docs/icon.md） */}
      <ExternalLinkIcon aria-hidden="true" className="ml-1 inline size-[1.25em] align-text-bottom" />
      <span className="sr-only">（新しいタブで開く）</span>
    </>
  );
}

export const TextLink = forwardRef<HTMLAnchorElement, TextLinkProps>(function TextLink(
  { external, className, asChild, children, ...props },
  ref,
) {
  const classes = cn(linkClasses, className);
  // 新しいタブで開くときは、開いた先から元のページを操作されないように noopener を付ける
  const externalProps = external ? { target: "_blank", rel: "noopener noreferrer" } : {};
  if (asChild && isValidElement<{ children?: ReactNode }>(children)) {
    return (
      <Slot ref={ref} className={classes} {...externalProps} {...props}>
        {cloneElement(children, undefined, decorate(children.props.children, external))}
      </Slot>
    );
  }
  return (
    <a ref={ref} className={classes} {...externalProps} {...props}>
      {decorate(children as ReactNode, external)}
    </a>
  );
});
