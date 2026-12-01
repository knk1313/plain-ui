import type { ReactNode } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { cn } from "../../lib/cn.js";
import { formatNumber } from "../../lib/number.js";

export interface PaginationLinkProps {
  href: string;
  className: string;
  /** 今のページのリンクだけに付く */
  "aria-current"?: "page";
  children: ReactNode;
}

export interface PaginationProps {
  /** 今のページ。1から数える */
  page: number;
  /** 全体のページ数。1以下のときは何も描かない */
  pageCount: number;
  /** ページの番号から、そのページのURLを作る。URLの形（クエリの名前、1ページ目で page を外すこと）は使う側で決める */
  href: (page: number) => string;
  /** ルーターのリンクで描くときに渡す。受け取った props をそのままリンクに渡す。省いたときは a で描く */
  renderLink?: (props: PaginationLinkProps) => ReactNode;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

type PageItem = number | "gap";

// 最初、最後、今のページの前後1ページを出し、間が空くところを「…」にする（例：1 … 4 5 6 … 20）。
// 間が1ページだけのときは、「…」にせずそのページを出す（1 … 3 のように、1つを「…」で隠さない）
function pageItems(page: number, pageCount: number): PageItem[] {
  const shown = [1, page - 1, page, page + 1, pageCount].filter((p, i, all) => p >= 1 && p <= pageCount && all.indexOf(p) === i);
  shown.sort((a, b) => a - b);
  const items: PageItem[] = [];
  for (const p of shown) {
    const prev = items[items.length - 1];
    if (typeof prev === "number" && p - prev === 2) items.push(prev + 1);
    else if (typeof prev === "number" && p - prev > 2) items.push("gap");
    items.push(p);
  }
  return items;
}

const defaultLink = (props: PaginationLinkProps) => <a {...props} />;

// 押せる範囲を44×44px以上にする（docs/layout/hit-area.md の押せる範囲）
const base = "inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-md px-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";
const linkClass = cn(base, "text-foreground hover:bg-secondary");
// 今のページは、色に加えて文字の太さと aria-current="page" で示す
const currentClass = cn(base, "bg-accent font-semibold text-accent-foreground");
// 最初と最後のページの「前へ」「次へ」は、位置を変えずに押せない見た目で残す
const disabledClass = cn(base, "text-foreground opacity-50");

// 件数が多い一覧のページ送り（docs/list.md）。ページの移動はURLを変えるため、すべてリンクで描く。
// 置き場所の幅が768px未満では、ページの番号を隠し、「前へ」「5 / 20」「次へ」だけにする。
// 画面の幅ではなく、外側の @container（本文の領域）の幅で切り替える（docs/layout/responsive.md の「幅とレスポンシブ」）
export function Pagination({ page, pageCount, href, renderLink = defaultLink, className }: PaginationProps) {
  if (pageCount <= 1) return null;
  const current = Math.min(Math.max(1, page), pageCount);

  // 見せる文字は短い「前へ」「次へ」にし、読み上げでは何へ移るかが分かる「前のページ」「次のページ」と伝える
  const step = (target: number, label: string, spokenLabel: string, icon: ReactNode, iconFirst: boolean) => {
    const children = (
      <>
        {iconFirst && icon}
        <span aria-hidden="true" className="text-trim">
          {label}
        </span>
        <span className="sr-only">{spokenLabel}</span>
        {!iconFirst && icon}
      </>
    );
    if (target < 1 || target > pageCount) {
      // href のないリンクは押せない。APG の無効なリンクの形（role="link" と aria-disabled）で、押せないことを伝える
      return (
        <span role="link" aria-disabled="true" className={disabledClass}>
          {children}
        </span>
      );
    }
    return renderLink({ href: href(target), className: linkClass, children });
  };

  return (
    <nav aria-label="ページ送り" className={className}>
      {/* 揃える要素は flex の子として置く。li を block のままにすると、中の inline-flex のリンクが文字のベースラインに乗り、中央からずれる（docs/layout/alignment.md の並びの揃え） */}
      <ul className="flex items-center justify-between gap-2 @3xl:justify-start">
        <li className="flex">{step(current - 1, "前へ", "前のページ", <ChevronLeftIcon aria-hidden="true" className="size-4 text-icon" />, true)}</li>
        {pageItems(current, pageCount).map((item, i) =>
          item === "gap" ? (
            <li key={`gap-${i}`} aria-hidden="true" className="hidden min-w-11 justify-center text-sm text-muted-foreground @3xl:flex">
              …
            </li>
          ) : (
            <li key={item} className="hidden @3xl:flex">
              {renderLink({
                href: href(item),
                className: item === current ? currentClass : linkClass,
                "aria-current": item === current ? "page" : undefined,
                children: <span className="text-trim tabular-nums">{formatNumber(item)}</span>,
              })}
            </li>
          ),
        )}
        <li className="flex @3xl:hidden">
          <span aria-hidden="true" className="text-sm tabular-nums text-foreground">
            {formatNumber(current)} / {formatNumber(pageCount)}
          </span>
          <span className="sr-only">
            {formatNumber(pageCount)}ページ中 {formatNumber(current)}ページ目
          </span>
        </li>
        <li className="flex">{step(current + 1, "次へ", "次のページ", <ChevronRightIcon aria-hidden="true" className="size-4 text-icon" />, false)}</li>
      </ul>
    </nav>
  );
}
