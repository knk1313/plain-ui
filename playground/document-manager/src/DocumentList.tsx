import { useEffect, useState } from "react";
import { CheckIcon, PlusIcon } from "lucide-react";
import {
  Badge, Banner, Button, DataTable, LinkButton, readDataTableQuery, writeDataTableQuery,
  type DataTableColumn, type DataTableFilter, type DataTableQuery, type DataTableSort, type DataTableStatus,
} from "../../../components/index.js";
import { formatDate, statusLabel, statusVariant, useDocuments, type DocumentItem } from "./data.js";
import { navigate } from "./router.js";

type View = "loaded" | "loading" | "empty" | "error";

const views: Record<View, string> = { loaded: "読み込んだ後", loading: "読み込み中", empty: "0件", error: "取得の失敗" };

// 見本の状態ごとに、DataTable に渡す取得の状態。0件は、取得に成功して中身がない状態にする
const viewStatus: Record<View, DataTableStatus> = { loaded: "ready", loading: "loading", empty: "ready", error: "error" };

const columns: DataTableColumn<DocumentItem>[] = [
  {
    key: "title",
    header: "タイトル",
    cell: item => (
      <a href={`#/documents/${item.id}`} className="rounded-sm text-interactive-text outline-none focus-visible:ring-2 focus-visible:ring-ring">
        {item.title}
      </a>
    ),
    sort: { asc: "タイトル順", desc: "タイトルの逆順" },
    className: "min-w-48",
  },
  {
    key: "status",
    header: "状態",
    cell: item => <Badge variant={statusVariant[item.status]}>{statusLabel[item.status]}</Badge>,
    className: "whitespace-nowrap text-center",
    list: true,
  },
  {
    key: "updated",
    header: "更新日",
    cell: item => formatDate(item.updatedAt),
    sort: { asc: "更新日が古い順", desc: "更新日が新しい順" },
    className: "whitespace-nowrap",
    list: true,
  },
];

const filters: DataTableFilter[] = [
  { key: "status", label: "状態", options: [{ value: "draft", label: statusLabel.draft }, { value: "shared", label: statusLabel.shared }] },
];

// 初めは、更新日の新しい順に並べる。初めの値はクエリに書かないので、メニューから開いたときと同じ URL になる
const defaultSort: DataTableSort = { key: "updated", order: "desc" };

const config = { columns, filters, defaultSort };

// 見本には API がないので、DataTable と同じ読み方で読んだ状態で、使う側が検索、絞り込み、並べ替えを行う
function filterAndSort(documents: DocumentItem[], query: DataTableQuery): DocumentItem[] {
  const q = query.q.trim().toLowerCase();
  const status = query.filters.status;
  const rows = documents.filter(d => (!q || d.title.toLowerCase().includes(q)) && (!status || d.status === status));
  const sign = query.sort.order === "asc" ? 1 : -1;
  return rows.sort((a, b) =>
    sign * (query.sort.key === "title" ? a.title.localeCompare(b.title, "ja") : a.updatedAt.localeCompare(b.updatedAt) || a.id - b.id),
  );
}

// 一覧の URL（# の後ろ）。クエリが空なら、? を付けない
const listPath = (next: URLSearchParams) => {
  const search = next.toString();
  return search ? `/documents?${search}` : "/documents";
};

// ドキュメントの一覧。検索、絞り込み、並べ替え、ページ、1ページの件数は、URL の # の後ろのクエリだけに持つ（docs/list/paging.md の LIST-003）。
// 一覧の上の並び、表と縦並びの一覧の切り替え、状態ごとの出し分けは DataTable に任せる（docs/components/data-table.md）
export function DocumentList({ params }: { params: URLSearchParams }) {
  // 見本だけの切り替え。URL には持たない
  const [view, setView] = useState<View>("loaded");
  const documents = useDocuments();
  const query = readDataTableQuery(params, config);

  const matched = view === "empty" ? [] : filterAndSort(documents, query);
  const pageCount = Math.max(1, Math.ceil(matched.length / query.perPage));
  const rows = matched.slice((query.page - 1) * query.perPage, query.page * query.perPage);

  // ページが範囲を超えたとき（削除して件数が減ったときなど）は、履歴に足さずに最後のページの URL へ置き換える。
  // 件数と範囲、ページ送りは URL のページを読むので、行だけを最後のページにすると表示がずれる
  const outOfRange = query.page > pageCount;
  useEffect(() => {
    if (outOfRange) navigate(listPath(writeDataTableQuery(params, { ...query, page: pageCount }, config)), { replace: true });
  });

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

      <DataTable
        itemName="ドキュメント"
        {...config}
        searchParams={params}
        // 検索の語が変わるたびに、履歴に足さず URL を置き換える（LIST-005）。DataTable が replace で知らせる
        onNavigate={(next, { replace }) => navigate(listPath(next), { replace })}
        href={next => `#${listPath(next)}`}
        rows={rows}
        total={matched.length}
        rowKey={item => String(item.id)}
        status={viewStatus[view]}
        onRetry={() => setView("loaded")}
        empty={{ message: "まだドキュメントがありません。", actionLabel: "ドキュメントを作成する", onAction: () => navigate("/documents/new") }}
      />
    </div>
  );
}
