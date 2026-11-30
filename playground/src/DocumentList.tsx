import { useState } from "react";
import { CheckIcon, PlusIcon } from "lucide-react";
import {
  Badge, Banner, Button, EmptyState, ErrorState, Skeleton, SortableHeader,
  Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow, type SortDirection,
} from "../../components/index.js";
import { documents, formatDate, statusLabel, type DocumentItem } from "./data.js";

type View = "loaded" | "loading" | "empty" | "error";

const views: Record<View, string> = { loaded: "読み込んだ後", loading: "読み込み中", empty: "0件", error: "取得の失敗" };

function StatusBadge({ item }: { item: DocumentItem }) {
  // 下書きは目的（書き終えて共有する）にまだ届いていないので inactive にする（docs/components.md のバッジ）
  return <Badge variant={item.status === "draft" ? "inactive" : "info"}>{statusLabel[item.status]}</Badge>;
}

export function DocumentList() {
  const [view, setView] = useState<View>("loaded");
  const [sort, setSort] = useState<SortDirection>("descending");
  const rows = [...documents].sort((a, b) => (sort === "ascending" ? 1 : -1) * a.updatedAt.localeCompare(b.updatedAt));
  const toggleSort = () => setSort(s => (s === "descending" ? "ascending" : "descending"));

  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold leading-normal">ドキュメント</h1>
          <Button variant="primary" className="ml-auto"><PlusIcon aria-hidden="true" className="size-4" />ドキュメントを作成する</Button>
        </div>
        <Banner variant="warning">容量が残りわずかです。不要なファイルをゴミ箱に移動してください。</Banner>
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

      <section aria-busy={view === "loading"}>
        {view === "loading" && (
          <ul className="space-y-2">
            {[48, 64, 40].map(w => <li key={w}><Skeleton className={`h-4 ${w === 48 ? "w-48" : w === 64 ? "w-64" : "w-40"}`} /></li>)}
          </ul>
        )}
        {view === "empty" && <EmptyState message="まだドキュメントがありません。" actionLabel="ドキュメントを作成する" onAction={() => setView("loaded")} />}
        {view === "error" && <ErrorState onRetry={() => setView("loaded")} />}
        {view === "loaded" && (
          <>
            {/* 置き場所の幅が足りるときは表にする */}
            <div className="hidden @2xl:block">
              <Table>
                <TableHead>
                  <TableRow>
                    <TableHeaderCell>タイトル</TableHeaderCell>
                    <TableHeaderCell className="text-center">状態</TableHeaderCell>
                    <SortableHeader direction={sort} onSort={toggleSort}>更新日</SortableHeader>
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
            {/* 幅が足りないときは、同じデータから縦並びの一覧にする。並べ替えの状態は保つ */}
            <div className="space-y-2 @2xl:hidden">
              <Button size="sm" variant="ghost" onClick={toggleSort}>
                {sort === "descending" ? "更新日の新しい順" : "更新日の古い順"}
              </Button>
              <ul className="divide-y border-y">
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
            </div>
          </>
        )}
      </section>
    </div>
  );
}
