"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Button } from "../button/Button.js";
import { Checkbox } from "../checkbox/Checkbox.js";
import { Chip } from "../chip/Chip.js";
import { EmptyState } from "../empty-state/EmptyState.js";
import { ErrorState } from "../error-state/ErrorState.js";
import { ItemRange } from "../item-range/ItemRange.js";
import { Label } from "../label/Label.js";
import { Pagination, type PaginationLinkProps } from "../pagination/Pagination.js";
import { Popover } from "../popover/Popover.js";
import { SearchField } from "../search-field/SearchField.js";
import { Select } from "../select/Select.js";
import { Skeleton } from "../skeleton/Skeleton.js";
import { SortableHeader } from "../table/SortableHeader.js";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "../table/Table.js";
import { cn } from "../../lib/cn.js";
import { formatNumber } from "../../lib/number.js";
import {
  PER_PAGE_OPTIONS,
  hasConditions,
  isReservedKey,
  readDataTableQuery,
  writeDataTableQuery,
  type DataTableFilter,
  type DataTableQuery,
  type DataTableSort,
  type PerPage,
  type SortOrder,
} from "./query.js";

export interface DataTableColumn<T> {
  /** 列を見分けるキー。並べ替えのできる列では、クエリの `sort` に書く値になる */
  key: string;
  /** 列の見出し */
  header: string;
  /** セルの中身 */
  cell: (row: T) => ReactNode;
  /**
   * 並べ替えのできる列に渡す、768px未満の並び順の選択に出す文言（「更新日が古い順」「更新日が新しい順」）。
   * 渡した列だけ、見出しを並べ替えのボタンにする
   */
  sort?: { asc: string; desc: string };
  /** 揃え（text-right）、折り返し（whitespace-nowrap、min-w-48）、隠す列の条件（hidden @3xl:table-cell）だけに使う。見出しとセルの両方に付く */
  className?: string;
  /** 縦並びの一覧にも出す。先頭の列はタイトルとしていつも出すので、2列目からのうち、状態と判断に要る列にだけ付ける */
  list?: boolean;
}

/** 選んでいる行。まとめての操作に渡す */
export interface DataTableSelection {
  /** 選んだ行の rowKey。all が true のときは、今のページの行の rowKey */
  ids: string[];
  /** 今の検索と絞り込みに一致するすべての項目を選んでいる。true のときは、ids ではなく条件で操作する */
  all: boolean;
  /** 選んでいる件数。確認のダイアログのタイトルに書く */
  count: number;
  /** 選択を外す。まとめての操作を終えた後に呼ぶ */
  clear: () => void;
}

// まとめての操作を置くときは、行のチェックボックスの名前に使う rowLabel も必ず渡す。片方だけを型で防ぐ
type SelectionProps<T> =
  | {
      /** まとめての操作のボタン。1件でも選ぶと、検索と絞り込みの場所に出す */
      bulkActions: (selection: DataTableSelection) => ReactNode;
      /** 行のチェックボックスの名前に使う、行のタイトル（「「週次の定例の議事録」を選ぶ」） */
      rowLabel: (row: T) => string;
    }
  | { bulkActions?: undefined; rowLabel?: undefined };

export type DataTableStatus = "ready" | "loading" | "error";

export type DataTableProps<T> = SelectionProps<T> & {
  /** 一覧の項目の名前（「ドキュメント」）。表の名前（「ドキュメントの一覧」）、検索欄の名前、0件の文言に使う */
  itemName: string;
  columns: DataTableColumn<T>[];
  /** 絞り込みの項目。3つまでは検索欄の隣に、4つ以上はポップオーバーにまとめる */
  filters?: DataTableFilter[];
  /** 並べ替えの初めの列と向き */
  defaultSort: DataTableSort;
  /** 検索欄を置く。省いたときは置く */
  searchable?: boolean;

  /** 今のURLのクエリ。表示するたびに、ここから状態を読む */
  searchParams: URLSearchParams;
  /** 状態を変えたときに、新しいクエリで呼ぶ。replace が true のとき（検索）は、履歴に足さずに今のURLを置き換える */
  onNavigate: (next: URLSearchParams, options: { replace: boolean }) => void;
  /** ページ送りのリンクの先を、クエリから作る。省いたときは `?<クエリ>` */
  href?: (next: URLSearchParams) => string;
  /** ページ送りをルーターのリンクで描くときに渡す（Pagination の renderLink） */
  renderLink?: (props: PaginationLinkProps) => ReactNode;

  /** 今のページの行。検索、絞り込み、並べ替え、ページ分けは、使う側が readDataTableQuery で読んだ状態で済ませておく */
  rows: T[];
  /** 今の検索と絞り込みに一致する、全体の件数 */
  total: number;
  /** 行を見分けるキー */
  rowKey: (row: T) => string;
  /** 取得の状態。省いたときは ready */
  status?: DataTableStatus;
  /** 取得に失敗したときの「もう一度読み込む」 */
  onRetry: () => void;
  /** データがまだないときの空の状態。検索や絞り込みで0件のときは、部品が「絞り込みを解除する」を出す */
  empty: { message: string; actionLabel: string; onAction: () => void };
  /** 行ごとの操作のボタン。表では末尾の列に、縦並びの一覧では項目の下に並べる */
  rowActions?: (row: T) => ReactNode;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
};

// 表にする幅。行ごとの操作のボタンを持つ表は、広い幅を条件にする（docs/layout/mobile.md）。
// クラス名を組み立てず、そのまま書く（Tailwind がクラスを読み取れるように）
const layouts = {
  plain: { table: "hidden @2xl:block", list: "@2xl:hidden" },
  actions: { table: "hidden @3xl:block", list: "@3xl:hidden" },
} as const;

const SKELETON_ROWS = [0, 1, 2, 3, 4];
const FOCUSABLE = "input:not(:disabled), select:not(:disabled), button:not(:disabled)";

const toDirection = (sort: DataTableSort, key: string) =>
  sort.key !== key ? "none" : sort.order === "asc" ? "ascending" : "descending";

// 押した直後に消える要素（チップの外すボタン、選択を解除する、すべての◯件を選ぶ、まとめての操作）から、フォーカスを移す先。
// onlyIfLost のときは、押した要素と一緒にフォーカスが消えたときだけ移し、使う側がほかへ移したフォーカスを奪わない
type PendingFocus = { target: "toolbar" | "clear" | { chip: number }; waitFor?: string; onlyIfLost?: boolean };

// 読んで比べる・行ごとに操作する表。Table に、検索、絞り込み、並べ替え、複数選択とまとめての操作、件数と範囲、ページ送りを組み合わせる（docs/list.md）。
// 状態はURLのクエリだけに持ち、部品はURLに触らない。読むクエリは searchParams で受け取り、変えたクエリは onNavigate で知らせる。
// データの取得、検索、並べ替えはしない。使う側が、同じ readDataTableQuery で読んだ状態で取得した今のページの行を rows で渡す。
// 置き場所の幅が足りないときは、同じ行を縦並びの一覧で見せる（docs/layout/mobile.md）。幅は、部品の外側の @container で測る
export function DataTable<T>(props: DataTableProps<T>) {
  const {
    itemName, columns, filters = [], defaultSort, searchable = true,
    searchParams, onNavigate, href = defaultHref, renderLink,
    rows, total, rowKey, status = "ready", onRetry, empty, rowActions, bulkActions, rowLabel, className,
  } = props;

  const config = { columns, filters, defaultSort };
  const query = readDataTableQuery(searchParams, config);
  // 選択を外す・フォーカスを移す時機の目印。データテーブルの持つ状態だけを並べた文字列にする
  const queryKey = writeDataTableQuery(new URLSearchParams(), query, config).toString();

  const filterKeys = filters.map(f => f.key).join(",");
  useEffect(() => {
    const reserved = filterKeys.split(",").filter(key => key !== "" && isReservedKey(key));
    if (reserved.length > 0) console.warn(`DataTable: 絞り込みのキー ${reserved.join("、")} は、検索、並べ替え、ページのクエリとぶつかる。別の名前にする`);
  }, [filterKeys]);

  const navigate = (patch: Partial<DataTableQuery>, replace = false) => {
    // 検索、絞り込み、並べ替え、1ページの件数を変えたときは、1ページ目に戻す（docs/list/paging.md の LIST-004）
    const next = { ...query, page: 1, ...patch };
    onNavigate(writeDataTableQuery(searchParams, next, config), { replace });
  };

  // 選択はURLに持たない。ページと条件が変わったら外す（LIST-010）。選んだ時の queryKey と今の queryKey が違えば、選んでいないとして読む
  const [selectionState, setSelectionState] = useState<{ key: string; ids: string[]; all: boolean }>({ key: queryKey, ids: [], all: false });
  const pageIds = status === "ready" ? rows.map(rowKey) : [];
  const current = selectionState.key === queryKey ? selectionState : { key: queryKey, ids: [], all: false };
  // 読み込み直して消えた行は、選んだままにしない
  const selectedIds = current.all ? pageIds : current.ids.filter(id => pageIds.includes(id));
  const selectedCount = current.all ? total : selectedIds.length;
  const selecting = bulkActions !== undefined && selectedCount > 0;
  const pageSelected = pageIds.length > 0 && pageIds.every(id => selectedIds.includes(id));

  const setSelection = (ids: string[], all = false) => setSelectionState({ key: queryKey, ids, all });
  const toggleRow = (id: string) => setSelection(selectedIds.includes(id) ? selectedIds.filter(i => i !== id) : [...selectedIds, id]);
  const togglePage = () => setSelection(pageSelected ? [] : pageIds);

  const toolbarRef = useRef<HTMLDivElement>(null);
  const chipsRef = useRef<HTMLUListElement>(null);
  const pendingFocus = useRef<PendingFocus | null>(null);
  // 押した要素が消えた後に、フォーカスを残すところへ移す。URLを変えたときは、新しいクエリで描き直されるまで待つ
  useEffect(() => {
    const pending = pendingFocus.current;
    if (!pending || pending.waitFor === queryKey) return;
    pendingFocus.current = null;
    const active = document.activeElement;
    if (pending.onlyIfLost && active && active !== document.body) return;
    const visible = (el: HTMLElement) => el.checkVisibility?.() ?? true;
    const chips = [...(chipsRef.current?.querySelectorAll<HTMLElement>("button") ?? [])];
    const chip = typeof pending.target === "object" && chips.length > 0 ? chips[Math.min(pending.target.chip, chips.length - 1)] : undefined;
    const fallback = [...(toolbarRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])].find(visible);
    const clear = pending.target === "clear" ? toolbarRef.current?.querySelector<HTMLElement>("[data-clear-selection]") : undefined;
    (chip ?? clear ?? fallback)?.focus();
  });

  const clearSelection = () => {
    pendingFocus.current = { target: "toolbar" };
    setSelection([]);
  };
  // 全件を選ぶと、押したボタンは消える。続けて押しても選択を外すだけで済む、隣の「選択を解除する」へ移す。
  // まとめての操作のボタンには移さない（Enterキーを押し続けたときに、そのまま実行しないため）
  const selectAll = () => {
    pendingFocus.current = { target: "clear" };
    setSelection(pageIds, true);
  };
  // まとめての操作を終えた使う側が呼ぶ。押したボタンはバーごと消える
  const clearFromAction = () => {
    if (selecting) pendingFocus.current = { target: "toolbar", onlyIfLost: true };
    setSelection([]);
  };
  const selection: DataTableSelection = { ids: selectedIds, all: current.all, count: selectedCount, clear: clearFromAction };

  const setFilter = (key: string, value: string) => {
    const next = { ...query.filters };
    if (value === "") delete next[key];
    else next[key] = value;
    navigate({ filters: next });
  };
  const activeFilters = filters.flatMap(f => {
    const option = f.options.find(o => o.value === query.filters[f.key]);
    return option ? [{ key: f.key, text: `${f.label}：${option.label}` }] : [];
  });
  const removeFilter = (key: string, index: number) => {
    pendingFocus.current = { target: { chip: index }, waitFor: queryKey };
    setFilter(key, "");
  };
  const clearConditions = () => {
    pendingFocus.current = { target: "toolbar", waitFor: queryKey };
    navigate({ q: "", filters: {} });
  };

  const sortBy = (key: string) => {
    // 今の列なら向きを替え、ほかの列なら昇順から始める
    const order: SortOrder = query.sort.key === key && query.sort.order === "asc" ? "desc" : "asc";
    navigate({ sort: { key, order } });
  };
  const sortOptions = columns.flatMap(c =>
    c.sort ? [{ value: `${c.key}:asc`, label: c.sort.asc }, { value: `${c.key}:desc`, label: c.sort.desc }] : [],
  );

  const layout = layouts[rowActions ? "actions" : "plain"];
  const ready = status === "ready";
  const filtered = hasConditions(query);
  const showResults = ready && total > 0;
  const pageCount = Math.ceil(total / query.perPage);
  const [first, ...rest] = columns;
  const listColumns = rest.filter(c => c.list);

  return (
    <div className={cn("@container space-y-4", className)}>
      {/* 一覧の上の並び（docs/list.md）。1件でも選ぶと、検索と絞り込みの場所を、まとめての操作のバーに替える */}
      <div ref={toolbarRef} className="flex flex-wrap items-center gap-2">
        {/* 件数の文は、選んでいないときも要素を置いたまま、中の文だけを替える。空のときは場所を取らない */}
        {bulkActions && (
          <p role="status" className="text-sm empty:sr-only">
            {selecting ? `${formatNumber(selectedCount)}件を選択中` : ""}
          </p>
        )}
        {selecting ? (
          <>
            {bulkActions(selection)}
            {pageSelected && !current.all && total > pageIds.length && (
              <Button variant="muted" size="sm" onClick={selectAll}>
                {`すべての${formatNumber(total)}件を選ぶ`}
              </Button>
            )}
            <Button data-clear-selection="" variant="muted" size="sm" onClick={clearSelection}>
              選択を解除する
            </Button>
          </>
        ) : (
          // 768px未満では、検索欄と「絞り込み」のボタンを1行に収め、折り返さない。折り返すと、検索欄と隣の操作が別の行に分かれる
          <div className="flex min-w-0 flex-1 items-center gap-2 @3xl:flex-wrap">
            {searchable && (
              <SearchField
                aria-label={`${itemName}を検索`}
                value={query.q}
                onChange={q => navigate({ q }, true)}
                className="min-w-0 flex-1 @2xl:w-80 @2xl:flex-none"
              />
            )}
            {filters.length > 0 && <Filters filters={filters} values={query.filters} onChange={setFilter} />}
          </div>
        )}
      </div>

      {!selecting && activeFilters.length > 0 && (
        <ul ref={chipsRef} className="flex flex-wrap items-center gap-2" aria-label="かけている絞り込み">
          {activeFilters.map((f, index) => (
            <li key={f.key} className="flex min-w-0">
              <Chip onRemove={() => removeFilter(f.key, index)} removeLabel={`「${f.text}」の絞り込みを外す`}>
                {f.text}
              </Chip>
            </li>
          ))}
          {activeFilters.length >= 2 && (
            <li className="flex">
              <Button
                variant="muted"
                size="sm"
                onClick={() => {
                  pendingFocus.current = { target: "toolbar", waitFor: queryKey };
                  navigate({ filters: {} });
                }}
              >
                すべて解除
              </Button>
            </li>
          )}
        </ul>
      )}

      {showResults && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <ItemRange total={total} page={query.page} pageSize={query.perPage} />
          {/* 縦並びの一覧には見出しがないので、並び順を選択で選ぶ。表の見出しと同じクエリを読み書きする */}
          {sortOptions.length > 0 && (
            <label className={cn("flex items-center gap-2 text-sm text-foreground", layout.list)}>
              並び順
              <Select
                value={`${query.sort.key}:${query.sort.order}`}
                onChange={e => {
                  const value = e.target.value;
                  const at = value.lastIndexOf(":");
                  navigate({ sort: { key: value.slice(0, at), order: value.slice(at + 1) as SortOrder } });
                }}
              >
                {sortOptions.map(o => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </Select>
            </label>
          )}
        </div>
      )}

      <div aria-busy={status === "loading"}>
        {status === "error" ? (
          <ErrorState onRetry={onRetry} />
        ) : ready && total === 0 ? (
          // 取得は成功して0件のとき。条件をかけているなら、条件を外す操作を置く（docs/writing/error-and-empty.md の「エラーと空の状態」）
          filtered ? (
            <EmptyState message={`条件に一致する${itemName}がありません。`} actionLabel="絞り込みを解除する" onAction={clearConditions} />
          ) : (
            <EmptyState {...empty} />
          )
        ) : (
          <>
            <div className={layout.table}>
              <Table aria-label={`${itemName}の一覧`}>
                <TableHead>
                  <TableRow>
                    {bulkActions && (
                      <TableHeaderCell className="w-px">
                        <Checkbox
                          aria-label="このページのすべてを選ぶ"
                          checked={pageSelected}
                          indeterminate={!pageSelected && selectedIds.length > 0}
                          disabled={!ready}
                          onChange={togglePage}
                        />
                      </TableHeaderCell>
                    )}
                    {columns.map(c =>
                      c.sort ? (
                        <SortableHeader key={c.key} direction={toDirection(query.sort, c.key)} onSort={() => sortBy(c.key)} className={c.className}>
                          {c.header}
                        </SortableHeader>
                      ) : (
                        <TableHeaderCell key={c.key} className={c.className}>{c.header}</TableHeaderCell>
                      ),
                    )}
                    {rowActions && (
                      <TableHeaderCell>
                        <span className="sr-only">操作</span>
                      </TableHeaderCell>
                    )}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {ready
                    ? rows.map(row => {
                        const id = rowKey(row);
                        return (
                          <TableRow key={id}>
                            {bulkActions && (
                              <TableCell>
                                <Checkbox aria-label={`「${rowLabel(row)}」を選ぶ`} checked={selectedIds.includes(id)} onChange={() => toggleRow(id)} />
                              </TableCell>
                            )}
                            {columns.map(c => (
                              <TableCell key={c.key} className={c.className}>{c.cell(row)}</TableCell>
                            ))}
                            {rowActions && (
                              <TableCell className="whitespace-nowrap">
                                <div className="flex items-center justify-end gap-2">{rowActions(row)}</div>
                              </TableCell>
                            )}
                          </TableRow>
                        );
                      })
                    : // 読み込み中は、読み込んだ後と同じ列で行の形を保つ（docs/components/skeleton.md）
                      SKELETON_ROWS.map(i => (
                        <TableRow key={i}>
                          {bulkActions && <TableCell><Skeleton className="size-5" /></TableCell>}
                          {columns.map(c => (
                            <TableCell key={c.key} className={c.className}><Skeleton className="h-4 w-24" /></TableCell>
                          ))}
                          {rowActions && <TableCell><Skeleton className="ml-auto h-8 w-24" /></TableCell>}
                        </TableRow>
                      ))}
                </TableBody>
              </Table>
            </div>

            {/* 幅が足りないときは、同じ行を縦並びの一覧にする。タイトル、状態、判断に要る列だけを出す（docs/layout/mobile.md の LAYOUT-025） */}
            <div className={cn("space-y-2", layout.list)}>
              {bulkActions && ready && (
                <Checkbox checked={pageSelected} indeterminate={!pageSelected && selectedIds.length > 0} onChange={togglePage}>
                  このページのすべてを選ぶ
                </Checkbox>
              )}
              <ul aria-label={`${itemName}の一覧`} className="divide-y border-y">
                {ready
                  ? rows.map(row => {
                      const id = rowKey(row);
                      return (
                        <li key={id} className="flex items-start gap-2 py-2">
                          {bulkActions && (
                            // 箱を、タイトルの1行目（leading-normal の text-base、24px）の中央にそろえる
                            <div className="flex h-6 shrink-0 items-center">
                              <Checkbox aria-label={`「${rowLabel(row)}」を選ぶ`} checked={selectedIds.includes(id)} onChange={() => toggleRow(id)} />
                            </div>
                          )}
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="leading-normal">{first?.cell(row)}</div>
                            {listColumns.length > 0 && (
                              <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                                {listColumns.map(c => (
                                  <span key={c.key} className="whitespace-nowrap">{c.cell(row)}</span>
                                ))}
                              </div>
                            )}
                            {rowActions && <div className="flex flex-wrap items-center gap-2 pt-1">{rowActions(row)}</div>}
                          </div>
                        </li>
                      );
                    })
                  : SKELETON_ROWS.map(i => (
                      <li key={i} className="space-y-2 py-2">
                        <Skeleton className="h-4 w-48" />
                        <Skeleton className="h-4 w-24" />
                      </li>
                    ))}
              </ul>
            </div>
          </>
        )}
      </div>

      {showResults && (
        // ページ送りは一覧の下に、1ページの件数の選択はその隣に置く。件数が25件以下なら、件数の選択は置かない（docs/list/paging.md の「件数が多い一覧」）
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Pagination
            page={query.page}
            pageCount={pageCount}
            href={page => href(writeDataTableQuery(searchParams, { ...query, page }, config))}
            renderLink={renderLink}
          />
          {total > PER_PAGE_OPTIONS[0] && (
            <label className="ml-auto flex items-center gap-2 text-sm text-foreground">
              表示件数
              <Select value={String(query.perPage)} onChange={e => navigate({ perPage: Number(e.target.value) as PerPage })}>
                {PER_PAGE_OPTIONS.map(n => (
                  <option key={n} value={n}>{n}件</option>
                ))}
              </Select>
            </label>
          )}
        </div>
      )}
    </div>
  );
}

function defaultHref(next: URLSearchParams): string {
  return `?${next.toString()}`;
}

interface FiltersProps {
  filters: DataTableFilter[];
  values: Record<string, string>;
  onChange: (key: string, value: string) => void;
}

// 絞り込みの項目。3つまでは検索欄の隣に選択を並べ、4つ以上は「絞り込み」のポップオーバーにまとめる。
// 3つまでのときも、置き場所が768px未満で横に並びきらないときは、ポップオーバーにまとめる（docs/list/search.md の「絞り込み」）。
// どちらも、選んだ時点でクエリを変える。かけている絞り込みは、一覧の上のチップで示す
function Filters({ filters, values, onChange }: FiltersProps) {
  const id = useId();
  const popover = (
    <Popover label="絞り込み">
      <div className="space-y-4">
        {filters.map(f => (
          <div key={f.key} className="space-y-2">
            <Label htmlFor={`${id}-${f.key}`}>{f.label}</Label>
            <Select id={`${id}-${f.key}`} value={values[f.key] ?? ""} onChange={e => onChange(f.key, e.target.value)}>
              <option value="">すべて</option>
              {f.options.map(o => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </Select>
          </div>
        ))}
      </div>
    </Popover>
  );
  if (filters.length > 3) return popover;
  return (
    <>
      {/* 閉じた選択にも項目の名前が見えるよう、選択肢に「状態：共有中」のように項目を含めて書く */}
      {filters.map(f => (
        <Select
          key={f.key}
          aria-label={f.label}
          value={values[f.key] ?? ""}
          onChange={e => onChange(f.key, e.target.value)}
          className="hidden @3xl:block"
        >
          <option value="">{f.label}：すべて</option>
          {f.options.map(o => (
            <option key={o.value} value={o.value}>{f.label}：{o.label}</option>
          ))}
        </Select>
      ))}
      <div className="flex @3xl:hidden">{popover}</div>
    </>
  );
}
