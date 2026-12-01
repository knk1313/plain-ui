import type { DetailsHTMLAttributes } from "react";
import { ChevronDownIcon } from "lucide-react";
import { cn } from "../../lib/cn.js";
import { formatNumber } from "../../lib/number.js";
import { Spinner } from "../spinner/Spinner.js";
import { TextLink } from "../text-link/TextLink.js";

/** 見つけたページ */
export interface WebSearchResult {
  /** ページの題 */
  title: string;
  /** ページのURL */
  url: string;
  /** サイトの名前（「Plain UI のドキュメント」「example.com」） */
  site: string;
}

// title は、ブラウザーのツールチップの属性と取り違えないように受け取らない。open は、開閉をブラウザーに任せるので受け取らない。
// results は、HTML の古い属性（検索欄の履歴の数）と名前が重なるので外す
export interface WebSearchResultsProps extends Omit<DetailsHTMLAttributes<HTMLDetailsElement>, "open" | "title" | "children" | "results"> {
  /** 検索した言葉。検索した順に並べる */
  queries: string[];
  /** 見つけたページ。検索している間は、見つかった分だけを渡す */
  results: WebSearchResult[];
  /** 検索している間は true にする */
  searching?: boolean;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// 返答の上に、検索した言葉と見つけたページの一覧を、たためる形で置く（docs/components/web-search-results.md）。
// ネイティブの <details> と <summary> で作り、開閉はブラウザーに任せる（Accordion、AgentThinking と同じ）。
// 既定はたたんでおき、閉じた行に件数を書く。ページは新しいタブで開く本文の中のリンクにする（返答を読みながら出典を開くため）
export function WebSearchResults({ queries, results, searching = false, className, ...props }: WebSearchResultsProps) {
  const summary = searching
    ? "ウェブを検索しています"
    : results.length > 0
      ? `ウェブを検索し、${formatNumber(results.length)}件のページを見つけました`
      : "ウェブを検索しましたが、ページは見つかりませんでした";

  return (
    <details className={cn("group", className)} {...props}>
      {/* 押せる範囲は、行の全体で高さ44px以上。ブラウザーの三角の印は消し、右のアイコンで示す（Accordion と同じ） */}
      <summary className="flex min-h-11 w-fit cursor-pointer list-none items-center gap-2 rounded-md text-sm leading-tight text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
        {/* 回転は、動きを減らす設定では止まる（Spinner の決まり）。止まっても「検索しています」の文字で分かる */}
        {searching && <Spinner />}
        <span className="text-trim">{summary}</span>
        {/* 開いているときは上向きにする。動きを減らす設定では止める（docs/interaction/motion.md の「動き」） */}
        <ChevronDownIcon
          aria-hidden="true"
          className="size-4 shrink-0 text-icon transition-transform duration-150 group-open:rotate-180 motion-reduce:transition-none"
        />
      </summary>
      <div className="mt-2 space-y-4 border-l pl-4 text-sm leading-relaxed">
        {queries.length > 0 && (
          <div className="space-y-1">
            <p className="text-muted-foreground">検索した言葉</p>
            <ul className="space-y-1 text-foreground">
              {queries.map((query, index) => (
                <li key={index} className="break-words">
                  「{query}」
                </li>
              ))}
            </ul>
          </div>
        )}
        {results.length > 0 && (
          <div className="space-y-1">
            <p className="text-muted-foreground">見つけたページ</p>
            <ol className="space-y-2">
              {results.map((result, index) => (
                <li key={index} className="min-w-0">
                  <p className="break-words">
                    <TextLink href={result.url} external>
                      {result.title}
                    </TextLink>
                  </p>
                  <p className="break-words text-muted-foreground">{result.site}</p>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </details>
  );
}
