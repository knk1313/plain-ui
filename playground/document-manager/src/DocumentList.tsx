import { useState } from "react";
import { CheckIcon, PlusIcon } from "lucide-react";
import {
  Badge, Banner, Button, Chip, EmptyState, ErrorState, ItemRange, LinkButton, Pagination, SearchField, Select, Skeleton, SortableHeader,
  Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow, type SortDirection,
} from "../../../components/index.js";
import { formatDate, statusLabel, statusVariant, useDocuments, type DocumentItem, type DocumentStatus } from "./data.js";
import { changeQuery, listHref, parseListQuery, perPageOptions, type ListQuery, type SortKey, type SortOrder } from "./listQuery.js";
import { navigate } from "./router.js";

type View = "loaded" | "loading" | "empty" | "error";

const views: Record<View, string> = { loaded: "読み込んだ後", loading: "読み込み中", empty: "0件", error: "取得の失敗" };

// 768px未満の並び順の選択肢。表の見出しと同じ状態（sort と order）を読み書きする
const sortOptions: { value: `${SortKey}-${SortOrder}`; label: string }[] = [
  { value: "updated-desc", label: "更新日が新しい順" },
  { value: "updated-asc", label: "更新日が古い順" },
  { value: "title-asc", label: "タイトル順" },
  { value: "title-desc", label: "タイトルの逆順" },
];

function StatusBadge({ item }: { item: DocumentItem }) {
  return <Badge variant={statusVariant[item.status]}>{statusLabel[item.status]}</Badge>;
}

function filterAndSort(documents: DocumentItem[], query: ListQuery): DocumentItem[] {
  const q = query.q.trim().toLowerCase();
  const rows = documents.filter(d => (!q || d.title.toLowerCase().includes(q)) && (!query.status || d.status === query.status));
  const sign = query.order === "asc" ? 1 : -1;
  return rows.sort((a, b) =>
    sign * (query.sort === "title" ? a.title.localeCompare(b.title, "ja") : a.updatedAt.localeCompare(b.updatedAt) || a.id - b.id),
  );
}

export function DocumentList({ params }: { params: URLSearchParams }) {
  // 見本だけの切り替え。URL には持たない
  const [view, setView] = useState<View>("loaded");
  const documents = useDocuments();
  const query = parseListQuery(params);
  const go = (change: Partial<ListQuery>, options?: { replace?: boolean }) => navigate(listHref(changeQuery(query, change)), options);

  const matched = filterAndSort(documents, query);
  const pageCount = Math.max(1, Math.ceil(matched.length / query.perPage));
  const page = Math.min(query.page, pageCount);
  const rows = matched.slice((page - 1) * query.perPage, page * query.perPage);
  const pageHref = (p: number) => `#${listHref({ ...query, page: p })}`;

  // 見出しを押したとき。並べていない列は、その列の初めの向き（更新日は新しい順、タイトルは昇順）から始める
  const sortBy = (key: SortKey) => {
    if (query.sort !== key) go({ sort: key, order: key === "updated" ? "desc" : "asc" });
    else go({ order: query.order === "asc" ? "desc" : "asc" });
  };
  const direction = (key: SortKey): SortDirection => (query.sort !== key ? "none" : query.order === "asc" ? "ascending" : "descending");
  const clearConditions = () => go({ q: "", status: "" });

  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold leading-normal">ドキュメント</h1>
          <LinkButton href="#/documents/new" variant="primary" className="ml-auto">
            <PlusIcon aria-hidden="true" className="size-4" />
            ドキュメントを作成する
          </LinkButton>
        </div>
        <Banner variant="warning">容量が残りわずかです。不要なドキュメントをゴミ箱に移動してください。</Banner>
      </section>

      {/* 見本だけの切り替え。状態ごとの見た目を確かめる */}
      <fieldset className="flex flex-wrap items-center gap-2 rounded-lg border p-4">
        <legend className="px-2 text-sm text-muted-foreground">見本の状態</legend>
        {(Object.keys(views) as View[]).map(v => (
          // 主要なボタンは、ドキュメントを作成するの1つだけにする。選んでいる状態は、面の色と印で示す
          <Button key={v} size="sm" variant={v === view ? "secondary" : "ghost"} aria-pressed={v === view} onClick={() => setView(v)}>
            {v === view && <CheckIcon aria-hidden="true" className="size-4" />}
            {views[v]}
          </Button>
        ))}
      </fieldset>

      <section aria-label="ドキュメントの一覧" aria-busy={view === "loading"} className="space-y-4">
        {/* 一覧の上の並び：検索と絞り込み、かけている絞り込みのチップ、件数と範囲（docs/list.md の「一覧の上の並び」） */}
        <div className="flex flex-wrap items-end gap-4">
          {/* 検索の語が変わるたびに、履歴に足さず URL を置き換える（LIST-005） */}
          <SearchField
            aria-label="ドキュメントを検索"
            placeholder="タイトルで探す"
            value={query.q}
            onChange={q => go({ q }, { replace: true })}
            className="min-w-48 flex-1 @2xl:max-w-sm"
          />
          {/* 絞り込みの項目は1つなので、ポップオーバーにまとめず、検索の隣に並べる */}
          <div className="flex items-center gap-2">
            <label htmlFor="status-filter" className="whitespace-nowrap text-sm">状態</label>
            <Select id="status-filter" value={query.status} onChange={e => go({ status: e.target.value as DocumentStatus | "" })}>
              <option value="">すべて</option>
              <option value="draft">{statusLabel.draft}</option>
              <option value="shared">{statusLabel.shared}</option>
            </Select>
          </div>
        </div>
        {query.status && (
          <ul className="flex flex-wrap items-center gap-2" aria-label="かけている絞り込み">
            <li>
              <Chip onRemove={() => go({ status: "" })} removeLabel={`「状態：${statusLabel[query.status]}」の絞り込みを外す`}>
                状態：{statusLabel[query.status]}
              </Chip>
            </li>
          </ul>
        )}

        {view === "loading" && (
          <ul className="space-y-2">
            {[48, 64, 40].map(w => <li key={w}><Skeleton className={`h-4 ${w === 48 ? "w-48" : w === 64 ? "w-64" : "w-40"}`} /></li>)}
          </ul>
        )}
        {view === "empty" && <EmptyState message="まだドキュメントがありません。" actionLabel="ドキュメントを作成する" onAction={() => navigate("/documents/new")} />}
        {view === "error" && <ErrorState onRetry={() => setView("loaded")} />}
        {view === "loaded" && matched.length === 0 && (
          // 0件のときは、検索と絞り込みを残し、条件を外す操作を置く。ページ送りは置かない
          <EmptyState message="条件に一致するドキュメントがありません。" actionLabel="絞り込みを解除する" onAction={clearConditions} />
        )}
        {view === "loaded" && matched.length > 0 && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <ItemRange total={matched.length} page={page} pageSize={query.perPage} />
              {/* 縦並びの一覧には見出しがないため、件数の横に並び順の選択を置く */}
              <div className="flex items-center gap-2 @2xl:hidden">
                <label htmlFor="sort-order" className="whitespace-nowrap text-sm">並び順</label>
                <Select
                  id="sort-order"
                  value={`${query.sort}-${query.order}`}
                  onChange={e => {
                    const [sort, order] = e.target.value.split("-") as [SortKey, SortOrder];
                    go({ sort, order });
                  }}
                >
                  {sortOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </Select>
              </div>
            </div>
            {/* 置き場所の幅が足りるときは表にする */}
            <div className="hidden @2xl:block">
              <Table>
                <TableHead>
                  <TableRow>
                    <SortableHeader direction={direction("title")} onSort={() => sortBy("title")}>タイトル</SortableHeader>
                    <TableHeaderCell className="text-center">状態</TableHeaderCell>
                    <SortableHeader direction={direction("updated")} onSort={() => sortBy("updated")}>更新日</SortableHeader>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rows.map(item => (
                    <TableRow key={item.id}>
                      <TableCell className="min-w-48">
                        <a href={`#/documents/${item.id}`} className="rounded-sm text-interactive-text outline-none focus-visible:ring-2 focus-visible:ring-ring">{item.title}</a>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-center"><StatusBadge item={item} /></TableCell>
                      <TableCell className="whitespace-nowrap">{formatDate(item.updatedAt)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            {/* 幅が足りないときは、同じ URL の状態から縦並びの一覧にする */}
            <ul className="divide-y border-y @2xl:hidden">
              {rows.map(item => (
                <li key={item.id} className="space-y-2 py-2">
                  <a href={`#/documents/${item.id}`} className="text-interactive-text">{item.title}</a>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <StatusBadge item={item} />
                    <span>{formatDate(item.updatedAt)}</span>
                  </div>
                </li>
              ))}
            </ul>
            {/* ページ送りは一覧の下に置き、1ページの件数の選択をその隣に置く。件数が25件以下なら、件数の選択は置かない */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <Pagination page={page} pageCount={pageCount} href={pageHref} className="min-w-0 flex-1" />
              {matched.length > 25 && (
                <div className="ml-auto flex items-center gap-2">
                  <label htmlFor="per-page" className="whitespace-nowrap text-sm">表示件数</label>
                  <Select id="per-page" value={String(query.perPage)} onChange={e => go({ perPage: Number(e.target.value) as ListQuery["perPage"] })}>
                    {perPageOptions.map(n => <option key={n} value={n}>{n}件</option>)}
                  </Select>
                </div>
              )}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
