import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { installPopoverPolyfill } from "../../test/popover.js";
import { Button } from "../button/Button.js";
import { DataTable, type DataTableColumn, type DataTableProps, type DataTableStatus } from "./DataTable.js";
import { readDataTableQuery, writeDataTableQuery, type DataTableFilter } from "./query.js";

installPopoverPolyfill();

interface Doc {
  id: string;
  title: string;
  status: "draft" | "shared";
  updatedAt: string;
}

const docs: Doc[] = Array.from({ length: 60 }, (_, i) => ({
  id: String(i + 1),
  title: `議事録 ${i + 1}`,
  status: i % 2 === 0 ? "shared" : "draft",
  updatedAt: `2026-11-${String((i % 28) + 1).padStart(2, "0")}`,
}));

const columns: DataTableColumn<Doc>[] = [
  { key: "title", header: "タイトル", cell: d => d.title, sort: { asc: "タイトル順", desc: "タイトルの逆順" }, className: "min-w-48" },
  { key: "status", header: "状態", cell: d => (d.status === "shared" ? "共有中" : "下書き"), list: true },
  { key: "updated", header: "更新日", cell: d => d.updatedAt, sort: { asc: "更新日が古い順", desc: "更新日が新しい順" } },
];

const filters: DataTableFilter[] = [
  { key: "status", label: "状態", options: [{ value: "draft", label: "下書き" }, { value: "shared", label: "共有中" }] },
];

const defaultSort = { key: "updated", order: "desc" } as const;
const config = { columns, filters, defaultSort };

type Navigate = DataTableProps<Doc>["onNavigate"];

// URLの代わりに、クエリを状態に持つ使う側。行は渡したクエリで絞り、今のページだけを渡す
function Harness({
  initial = "",
  onNavigate,
  status,
  data = docs,
  selectable = false,
}: {
  initial?: string;
  onNavigate?: Navigate;
  status?: DataTableStatus;
  data?: Doc[];
  selectable?: boolean;
}) {
  const [params, setParams] = useState(() => new URLSearchParams(initial));
  const query = readDataTableQuery(params, config);
  const matched = data.filter(d => d.title.includes(query.q) && (!query.filters.status || d.status === query.filters.status));
  const rows = matched.slice((query.page - 1) * query.perPage, query.page * query.perPage);
  const selection = selectable
    ? {
        rowLabel: (d: Doc) => d.title,
        bulkActions: (s: { count: number; all: boolean; clear: () => void }) => <Button onClick={s.clear}>{s.all ? "すべてをゴミ箱に移動する" : `${s.count}件をゴミ箱に移動する`}</Button>,
      }
    : {};
  return (
    <DataTable
      itemName="ドキュメント"
      {...config}
      searchParams={params}
      onNavigate={(next, options) => {
        onNavigate?.(next, options);
        setParams(next);
      }}
      href={next => `/documents?${next}`}
      rows={rows}
      total={matched.length}
      rowKey={d => d.id}
      status={status}
      onRetry={() => {}}
      empty={{ message: "まだドキュメントがありません。", actionLabel: "ドキュメントを作成する", onAction: () => {} }}
      {...selection}
    />
  );
}

const table = () => screen.getByRole("table", { name: "ドキュメントの一覧" });

describe("readDataTableQuery と writeDataTableQuery", () => {
  it("知らない値は、初めの値として読む", () => {
    const q = readDataTableQuery(new URLSearchParams("sort=owner&order=up&page=-1&per_page=20&status=deleted"), config);
    expect(q).toEqual({ q: "", filters: {}, sort: defaultSort, page: 1, perPage: 50 });
  });

  it("初めの値は書かず、データテーブルの持たないキーは引き継ぐ", () => {
    const base = new URLSearchParams("tab=mine&page=3");
    const next = writeDataTableQuery(base, { q: "議事録", filters: { status: "shared" }, sort: defaultSort, page: 1, perPage: 50 }, config);
    expect(next.toString()).toBe(new URLSearchParams("tab=mine&q=議事録&status=shared").toString());
  });
});

describe("DataTable", () => {
  it("クエリから並べ替え、ページ、件数を読んで表示する", () => {
    render(<Harness initial="sort=title&order=asc&page=2&per_page=25" />);
    expect(screen.getByText("60件中 26〜50件")).toBeTruthy();
    const header = within(table()).getByRole("columnheader", { name: "タイトル" });
    expect(header.getAttribute("aria-sort")).toBe("ascending");
    expect(screen.getByRole("link", { name: "2" }).getAttribute("aria-current")).toBe("page");
  });

  it("ページ送りのリンクは、ほかの状態を保ったままページだけを変え、1ページ目では page を外す", () => {
    render(<Harness initial="q=議事録&page=2&per_page=25" />);
    expect(screen.getByRole("link", { name: "次のページ" }).getAttribute("href")).toBe(`/documents?${new URLSearchParams("q=議事録&page=3&per_page=25")}`);
    expect(screen.getByRole("link", { name: "前のページ" }).getAttribute("href")).toBe(`/documents?${new URLSearchParams("q=議事録&per_page=25")}`);
  });

  it("検索の語を打ってすぐに絞り込みや並べ替えを変えても、どちらもクエリに残す", () => {
    vi.useFakeTimers();
    const onNavigate = vi.fn<Navigate>();
    render(<Harness onNavigate={onNavigate} />);
    fireEvent.change(screen.getByRole("searchbox", { name: "ドキュメントを検索" }), { target: { value: "1" } });
    fireEvent.click(within(table()).getByRole("button", { name: "タイトル" }));
    fireEvent.change(screen.getByRole("combobox", { name: "状態" }), { target: { value: "shared" } });
    act(() => vi.advanceTimersByTime(300));
    vi.useRealTimers();
    expect(onNavigate.mock.lastCall![0].toString()).toBe("q=1&status=shared&sort=title&order=asc");
  });

  it("検索は履歴に足さずに置き換え、1ページ目に戻す", () => {
    vi.useFakeTimers();
    const onNavigate = vi.fn<Navigate>();
    render(<Harness initial="page=2" onNavigate={onNavigate} />);
    fireEvent.change(screen.getByRole("searchbox", { name: "ドキュメントを検索" }), { target: { value: "1" } });
    act(() => vi.advanceTimersByTime(300));
    vi.useRealTimers();
    expect(onNavigate).toHaveBeenCalledTimes(1);
    const [next, options] = onNavigate.mock.calls[0]!;
    expect(next.toString()).toBe("q=1");
    expect(options).toEqual({ replace: true });
  });

  it("見出しで並べ替えると、履歴に足し、初めの並べ替えに戻したら sort と order を外す", () => {
    const onNavigate = vi.fn<Navigate>();
    render(<Harness onNavigate={onNavigate} />);
    fireEvent.click(within(table()).getByRole("button", { name: "更新日" }));
    expect(onNavigate.mock.calls[0]![0].toString()).toBe("sort=updated&order=asc");
    expect(onNavigate.mock.calls[0]![1]).toEqual({ replace: false });
    fireEvent.click(within(table()).getByRole("button", { name: "更新日" }));
    expect(onNavigate.mock.calls[1]![0].toString()).toBe("");
  });

  it("縦並びの一覧の並び順の選択は、表の見出しと同じクエリを書く", () => {
    const onNavigate = vi.fn<Navigate>();
    render(<Harness onNavigate={onNavigate} />);
    fireEvent.change(screen.getByRole("combobox", { name: "並び順" }), { target: { value: "title:asc" } });
    expect(onNavigate.mock.calls[0]![0].toString()).toBe("sort=title&order=asc");
  });

  it("1ページの件数を変えたら、1ページ目に戻す", () => {
    const onNavigate = vi.fn<Navigate>();
    render(<Harness initial="page=2" onNavigate={onNavigate} />);
    fireEvent.change(screen.getByRole("combobox", { name: "表示件数" }), { target: { value: "25" } });
    expect(onNavigate.mock.calls[0]![0].toString()).toBe("per_page=25");
  });

  it("かけている絞り込みをチップで示し、チップから外せる", () => {
    render(<Harness />);
    // 3つまでの絞り込みは、検索欄の隣の選択で選ぶ
    fireEvent.change(screen.getByRole("combobox", { name: "状態" }), { target: { value: "shared" } });
    const chips = screen.getByRole("list", { name: "かけている絞り込み" });
    expect(within(chips).getByText("状態：共有中")).toBeTruthy();
    expect(screen.getByText("30件")).toBeTruthy();
    fireEvent.click(within(chips).getByRole("button", { name: "「状態：共有中」の絞り込みを外す" }));
    expect(screen.queryByRole("list", { name: "かけている絞り込み" })).toBeNull();
    expect(screen.getByText("60件中 1〜50件")).toBeTruthy();
    // 外したチップの代わりに、一覧の上の最初の操作へフォーカスを移す
    expect(document.activeElement).toBe(screen.getByRole("searchbox", { name: "ドキュメントを検索" }));
  });

  it("4つ以上の絞り込みは、ポップオーバーにまとめる", () => {
    const many: DataTableFilter[] = ["a", "b", "c", "d"].map(key => ({ key, label: key, options: [{ value: "1", label: "1" }] }));
    render(
      <DataTable
        itemName="ドキュメント"
        columns={columns}
        filters={many}
        defaultSort={defaultSort}
        searchParams={new URLSearchParams()}
        onNavigate={() => {}}
        rows={docs.slice(0, 3)}
        total={3}
        rowKey={d => d.id}
        onRetry={() => {}}
        empty={{ message: "", actionLabel: "", onAction: () => {} }}
      />,
    );
    expect(screen.getByRole("button", { name: "絞り込み" })).toBeTruthy();
    // 選択は、ポップオーバーの中の、ラベルの付いた選択だけ（閉じている間は読み上げから隠れる）
    expect(screen.getAllByRole("combobox", { name: "a", hidden: true })).toHaveLength(1);
  });

  it("行を選ぶと、検索の場所をまとめての操作のバーに替え、件数を role=status で伝える", () => {
    render(<Harness selectable />);
    const status = screen.getByRole("status");
    expect(status.textContent).toBe("");
    fireEvent.click(within(table()).getByRole("checkbox", { name: "「議事録 1」を選ぶ" }));
    expect(status.textContent).toBe("1件を選択中");
    expect(screen.queryByRole("searchbox")).toBeNull();
    expect(screen.getByRole("button", { name: "1件をゴミ箱に移動する" })).toBeTruthy();
    const all = within(table()).getByRole("checkbox", { name: "このページのすべてを選ぶ" });
    expect(all).toHaveProperty("indeterminate", true);
  });

  it("見出しのチェックボックスは今のページだけを選び、全件はバーの操作で選ぶ", () => {
    render(<Harness selectable />);
    fireEvent.click(within(table()).getByRole("checkbox", { name: "このページのすべてを選ぶ" }));
    expect(screen.getByRole("status").textContent).toBe("50件を選択中");
    fireEvent.click(screen.getByRole("button", { name: "すべての60件を選ぶ" }));
    expect(screen.getByRole("status").textContent).toBe("60件を選択中");
    expect(screen.getByRole("button", { name: "すべてをゴミ箱に移動する" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "選択を解除する" }));
    expect(screen.getByRole("status").textContent).toBe("");
    expect(document.activeElement).toBe(screen.getByRole("searchbox", { name: "ドキュメントを検索" }));
  });

  it("全件を選んで押したボタンが消えても、フォーカスを隣の「選択を解除する」に残す", () => {
    render(<Harness selectable />);
    fireEvent.click(within(table()).getByRole("checkbox", { name: "このページのすべてを選ぶ" }));
    const selectAll = screen.getByRole("button", { name: "すべての60件を選ぶ" });
    act(() => selectAll.focus());
    fireEvent.click(selectAll);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "選択を解除する" }));
  });

  it("まとめての操作が selection.clear() で選択を外したら、消えたボタンのフォーカスを検索欄へ移す。ほかに移したフォーカスは奪わない", () => {
    render(
      <>
        <Harness selectable />
        <button type="button">ほかの操作</button>
      </>,
    );
    const pick = () => fireEvent.click(within(table()).getByRole("checkbox", { name: "「議事録 1」を選ぶ" }));
    pick();
    const trash = screen.getByRole("button", { name: "1件をゴミ箱に移動する" });
    act(() => trash.focus());
    fireEvent.click(trash);
    expect(screen.getByRole("status").textContent).toBe("");
    expect(document.activeElement).toBe(screen.getByRole("searchbox", { name: "ドキュメントを検索" }));

    pick();
    const other = screen.getByRole("button", { name: "ほかの操作" });
    act(() => other.focus());
    fireEvent.click(screen.getByRole("button", { name: "1件をゴミ箱に移動する" }));
    expect(document.activeElement).toBe(other);
  });

  it("並べ替えを変えたら、選択を外す", () => {
    render(<Harness selectable />);
    fireEvent.click(within(table()).getByRole("checkbox", { name: "「議事録 1」を選ぶ" }));
    expect(screen.getByRole("status").textContent).toBe("1件を選択中");
    fireEvent.change(screen.getByRole("combobox", { name: "並び順" }), { target: { value: "title:asc" } });
    expect(screen.getByRole("status").textContent).toBe("");
  });

  it("読み込み中は aria-busy を付け、件数とページ送りを出さない", () => {
    const { container } = render(<Harness status="loading" />);
    expect(container.querySelector("[aria-busy=true]")).not.toBeNull();
    expect(screen.queryByText(/件中/)).toBeNull();
    expect(screen.queryByRole("navigation", { name: "ページ送り" })).toBeNull();
  });

  it("取得に失敗したら、もう一度読み込む手段を出す", () => {
    render(<Harness status="error" />);
    expect(screen.getByRole("alert")).toBeTruthy();
    expect(screen.getByRole("button", { name: "もう一度読み込む" })).toBeTruthy();
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("データがないときと、条件に一致しないときで、文言と操作を分ける", () => {
    const { unmount } = render(<Harness data={[]} />);
    expect(screen.getByText("まだドキュメントがありません。")).toBeTruthy();
    expect(screen.getByRole("button", { name: "ドキュメントを作成する" })).toBeTruthy();
    unmount();

    render(<Harness initial="q=見つからない" />);
    expect(screen.getByText("条件に一致するドキュメントがありません。")).toBeTruthy();
    // 0件のときも、検索欄は消さず、ページ送りは置かない
    expect(screen.getByRole("searchbox")).toBeTruthy();
    expect(screen.queryByRole("navigation", { name: "ページ送り" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "絞り込みを解除する" }));
    expect(screen.getByText("60件中 1〜50件")).toBeTruthy();
  });
});
