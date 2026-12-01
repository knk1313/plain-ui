import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Badge } from "../badge/Badge.js";
import { Button } from "../button/Button.js";
import type { StatusVariant } from "../../lib/variant.js";
import { DataTable, type DataTableColumn, type DataTableStatus } from "./DataTable.js";
import { readDataTableQuery, type DataTableFilter, type DataTableSort } from "./query.js";

type Status = "draft" | "shared";
type Folder = "my" | "team";

interface Doc {
  id: string;
  title: string;
  status: Status;
  folder: Folder;
  updatedAt: string;
}

// 状態の文言とバッジの色（docs/color.md）。下書きは目的にまだ届いていないので inactive にする
const statusLabel = { draft: "下書き", shared: "共有中" } as const satisfies Record<Status, string>;
const statusVariant = { draft: "inactive", shared: "info" } as const satisfies Record<Status, StatusVariant>;
const folderLabel = { my: "自分のドキュメント", team: "チームのドキュメント" } as const satisfies Record<Folder, string>;

const titles = ["週次の定例の議事録", "デザインの決まりの見直し", "採用面接の評価表", "四半期の売上の報告", "新しい部品の提案書"];
const docs: Doc[] = Array.from({ length: 134 }, (_, i) => ({
  id: String(i + 1),
  title: `${titles[i % titles.length]}（${i + 1}）`,
  status: i % 3 === 0 ? "draft" : "shared",
  folder: i % 4 === 0 ? "team" : "my",
  updatedAt: `2026-${String(11 - (i % 10)).padStart(2, "0")}-${String((i % 27) + 1).padStart(2, "0")}`,
}));

const formatDate = (iso: string) => iso.replace(/^(\d+)-0?(\d+)-0?(\d+)$/, "$1年$2月$3日");

const columns: DataTableColumn<Doc>[] = [
  { key: "title", header: "タイトル", cell: d => d.title, sort: { asc: "タイトル順", desc: "タイトルの逆順" }, className: "min-w-48" },
  {
    key: "status",
    header: "状態",
    cell: d => <Badge variant={statusVariant[d.status]}>{statusLabel[d.status]}</Badge>,
    className: "whitespace-nowrap text-center",
    list: true,
  },
  { key: "folder", header: "フォルダ", cell: d => folderLabel[d.folder], className: "hidden whitespace-nowrap @4xl:table-cell" },
  {
    key: "updated",
    header: "更新日",
    cell: d => formatDate(d.updatedAt),
    sort: { asc: "更新日が古い順", desc: "更新日が新しい順" },
    className: "whitespace-nowrap",
    list: true,
  },
];

const filters: DataTableFilter[] = [
  { key: "status", label: "状態", options: [{ value: "draft", label: "下書き" }, { value: "shared", label: "共有中" }] },
  { key: "folder", label: "フォルダ", options: [{ value: "my", label: "自分のドキュメント" }, { value: "team", label: "チームのドキュメント" }] },
];

const defaultSort: DataTableSort = { key: "updated", order: "desc" };

interface DemoProps {
  /** 始めのURLのクエリ */
  initial?: string;
  status?: DataTableStatus;
  data?: Doc[];
  filters?: DataTableFilter[];
  selectable?: boolean;
  actions?: boolean;
}

// 使う側の見本。ストーリーではURLを変えられないので、クエリを状態に持ち、onNavigate と renderLink でそれを書き換える。
// 実際の画面では、ルーターの searchParams と push / replace を渡す。行の検索、絞り込み、並べ替え、ページ分けは使う側が行う
function Demo({ initial = "", status = "ready", data = docs, filters: shownFilters = filters, selectable = true, actions = true }: DemoProps) {
  const [params, setParams] = useState(() => new URLSearchParams(initial));
  const config = { columns, filters: shownFilters, defaultSort };
  const query = readDataTableQuery(params, config);
  const matched = data
    .filter(d => d.title.includes(query.q))
    .filter(d => (!query.filters.status || d.status === query.filters.status) && (!query.filters.folder || d.folder === query.filters.folder))
    .sort((a, b) => {
      const by = query.sort.key === "title" ? a.title.localeCompare(b.title, "ja") : a.updatedAt.localeCompare(b.updatedAt);
      return query.sort.order === "asc" ? by : -by;
    });
  const rows = matched.slice((query.page - 1) * query.perPage, query.page * query.perPage);
  const selection = selectable
    ? {
        rowLabel: (d: Doc) => d.title,
        bulkActions: () => <Button variant="danger">ゴミ箱に移動する</Button>,
      }
    : {};

  return (
    <DataTable
      itemName="ドキュメント"
      {...config}
      searchParams={params}
      onNavigate={next => setParams(next)}
      renderLink={({ href, ...props }) => (
        <a
          href={href}
          {...props}
          onClick={e => {
            e.preventDefault();
            setParams(new URLSearchParams(href.slice(1)));
          }}
        />
      )}
      rows={rows}
      total={matched.length}
      rowKey={d => d.id}
      status={status}
      onRetry={() => {}}
      empty={{ message: "まだドキュメントがありません。", actionLabel: "ドキュメントを作成する", onAction: () => {} }}
      rowActions={actions ? d => <Button size="sm" aria-label={`「${d.title}」を共有する`}>共有する</Button> : undefined}
      {...selection}
    />
  );
}

const meta = {
  title: "表/DataTable",
  component: Demo,
} satisfies Meta<typeof Demo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "標準" };

export const Filtered: Story = {
  name: "絞り込みと並べ替えをかけたとき",
  args: { initial: "status=shared&folder=my&sort=title&order=asc&page=2&per_page=25" },
};

export const Selected: Story = {
  name: "行を選んだとき",
  play: async ({ canvas, userEvent }) => {
    const table = canvas.getByRole("table", { name: "ドキュメントの一覧" });
    const boxes = table.querySelectorAll<HTMLInputElement>("tbody input[type=checkbox]");
    await userEvent.click(boxes[0]!);
    await userEvent.click(boxes[1]!);
  },
};

export const PageSelected: Story = {
  name: "ページのすべてを選んだとき",
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getAllByRole("checkbox", { name: "このページのすべてを選ぶ" })[0]!);
  },
};

export const Loading: Story = { name: "読み込み中", args: { status: "loading" } };
export const LoadError: Story = { name: "取得の失敗", args: { status: "error" } };
export const Empty: Story = { name: "データがないとき", args: { data: [] } };
export const NoMatch: Story = { name: "条件に一致しないとき", args: { initial: "q=見つからない語&status=draft" } };

export const WithoutActions: Story = {
  name: "複数選択と行の操作がないとき",
  args: { selectable: false, actions: false },
};

const manyFilters: DataTableFilter[] = [
  ...filters,
  { key: "owner", label: "作成者", options: [{ value: "me", label: "自分" }, { value: "others", label: "自分以外" }] },
  { key: "type", label: "種類", options: [{ value: "doc", label: "文書" }, { value: "sheet", label: "表" }] },
];

// 4つ以上の絞り込みは、「絞り込み」のポップオーバーにまとめる
export const ManyFilters: Story = {
  name: "絞り込みが4つ以上（開いた状態）",
  args: { filters: manyFilters, initial: "status=shared" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "絞り込み" }));
  },
};

// 画面が広くても、置き場所が狭ければ縦並びの一覧にする（サイドバーの横、ダイアログの中など）
export const Narrow: Story = {
  name: "狭い入れ物に置いたとき",
  args: { initial: "status=shared" },
  decorators: [Story => <div className="max-w-sm"><Story /></div>],
};
