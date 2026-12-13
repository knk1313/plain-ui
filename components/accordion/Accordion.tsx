"use client";

import { createContext, useContext, useId, type DetailsHTMLAttributes, type ReactNode } from "react";
import { ChevronDownIcon } from "lucide-react";
import { cn } from "../../lib/cn.js";

// アコーディオン。ネイティブの <details> と <summary> で作り、開閉、キーボード（Enter・Space）、
// 開閉の状態の読み上げ、ページ内の検索で閉じた中身を開くことは、ブラウザーに任せる（docs/components/accordion.md の「アコーディオン」）。
// 同時に1つだけ開く形は、<details> の name 属性で作る。対応しないブラウザーでは、複数を同時に開ける形になるだけで壊れない

// 同じグループの AccordionItem に配る name。exclusive でないときは undefined
const AccordionContext = createContext<string | undefined>(undefined);

export interface AccordionProps {
  /**
   * true にすると、同時に1つだけ開く。開いた項目のほかは、ブラウザーが閉じる（<details> の name 属性）。
   * 省いたときは false で、いくつでも同時に開ける
   */
  exclusive?: boolean;
  /** AccordionItem を並べる */
  children: ReactNode;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

export function Accordion({ exclusive = false, children, className }: AccordionProps) {
  // name はページの中のすべての <details> で共有されるので、グループごとに重ならない値を作る
  const name = useId();
  return (
    <AccordionContext.Provider value={exclusive ? name : undefined}>
      {/* 項目の境目は、上下と項目の間の線で示す */}
      <div className={cn("divide-y border-y", className)}>{children}</div>
    </AccordionContext.Provider>
  );
}

// name は Accordion の exclusive で、開閉は defaultOpen で決めるので、直接は受け取らない。
// title は、ブラウザーのツールチップの属性と取り違えないように受け取らない
export interface AccordionItemProps extends Omit<DetailsHTMLAttributes<HTMLDetailsElement>, "name" | "open" | "title" | "children"> {
  /**
   * 開閉の行（summary）に出す名前。文字列だけを受け取り、見出しの要素は入れない。
   * summary はボタンとして読み上げられ、中の見出しは読み上げの見出しの一覧に出ないことがあるため
   */
  label: string;
  /** 開いたときに出す中身 */
  children: ReactNode;
  /** 最初に開いておく。開いた後の開閉は、ブラウザーが持つ */
  defaultOpen?: boolean;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

export function AccordionItem({ label, children, defaultOpen = false, className, ...props }: AccordionItemProps) {
  const name = useContext(AccordionContext);
  return (
    // open は最初の描画でだけ付ける。React は値が変わらない限り属性を書き直さないので、利用者が開閉しても戻されない
    <details name={name} open={defaultOpen || undefined} className={cn("group", className)} {...props}>
      {/* 押せる範囲は、行の全体で高さ44px以上。ブラウザーの三角の印（list-item の印と ::-webkit-details-marker）は消し、右端のアイコンで示す */}
      <summary className="flex min-h-11 cursor-pointer list-none items-center rounded-md px-4 py-2 text-sm leading-tight font-medium text-foreground outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
        {/* Radio と同じ形にする。名前が折り返しても、アイコンを名前の1行目に揃える（docs/layout/alignment.md の並びの揃え）。
            アイコンは1行目の高さの枠（h-lh）の中央に置き、名前とアイコンの組を44pxの行の中央に置く。1行のときは、どちらも行の中央に来る */}
        <span className="flex flex-1 items-start justify-between gap-4">
          <span>{label}</span>
          {/* 開いているときは上向きにする。動きは向きの変化だけで、動きを減らす設定では止める（docs/interaction/motion.md の「動き」） */}
          <span className="flex h-lh shrink-0 items-center">
            <ChevronDownIcon
              aria-hidden="true"
              className="size-4 text-icon transition-transform duration-150 group-open:rotate-180 motion-reduce:transition-none"
            />
          </span>
        </span>
      </summary>
      <div className="px-4 pt-2 pb-4 text-sm leading-relaxed text-foreground">{children}</div>
    </details>
  );
}
