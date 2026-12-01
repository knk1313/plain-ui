// データテーブルの状態（検索、絞り込み、並べ替え、ページ、1ページの件数）と、URLのクエリの読み書き（docs/list/paging.md の「一覧の状態とURL」）。
// URLそのものには触らない。読むのは使う側から渡された URLSearchParams で、書いた結果も URLSearchParams で返す。
// 使う側は、同じ関数でクエリを読み、データの取得に使う。部品と使う側が、同じ読み方で同じ状態を見るためである

export type SortOrder = "asc" | "desc";

/** 1ページの件数の選択肢。画面ごとに変えない（docs/list/paging.md の LIST-009） */
export const PER_PAGE_OPTIONS = [25, 50, 100] as const;
export type PerPage = (typeof PER_PAGE_OPTIONS)[number];
const DEFAULT_PER_PAGE: PerPage = 50;

export interface DataTableFilterOption {
  /** クエリに書く値（`status=shared` の `shared`） */
  value: string;
  /** 画面に出す文言（「共有中」） */
  label: string;
}

export interface DataTableFilter {
  /** クエリのキー（`status`）。`q`、`sort`、`order`、`page`、`per_page` は使えない */
  key: string;
  /** 絞り込みの項目の名前（「状態」）。チップでは「状態：共有中」のように書く */
  label: string;
  options: DataTableFilterOption[];
}

export interface DataTableSort {
  /** 並べ替える列の key */
  key: string;
  order: SortOrder;
}

/** 状態を読むのに要る設定。DataTable に渡す columns、filters、defaultSort と同じものを渡す */
export interface DataTableQueryConfig {
  /** 並べ替えのできる列は、sort を持つ */
  columns: readonly { key: string; sort?: unknown }[];
  filters?: readonly DataTableFilter[];
  /** 並べ替えの初めの列と向き。クエリに書かない */
  defaultSort: DataTableSort;
}

export interface DataTableQuery {
  /** 検索の語。なければ空の文字列 */
  q: string;
  /** かけている絞り込み。かけていない項目のキーは持たない */
  filters: Record<string, string>;
  sort: DataTableSort;
  /** 今のページ。1から数える */
  page: number;
  perPage: PerPage;
}

const RESERVED = ["q", "sort", "order", "page", "per_page"];

function sortable(config: DataTableQueryConfig): string[] {
  return config.columns.filter(c => c.sort !== undefined).map(c => c.key);
}

/** URLのクエリから状態を読む。知らない値（並べ替えられない列、選択肢にない絞り込み、25・50・100以外の件数）は、初めの値として読む */
export function readDataTableQuery(searchParams: URLSearchParams, config: DataTableQueryConfig): DataTableQuery {
  const filters: Record<string, string> = {};
  for (const filter of config.filters ?? []) {
    const value = searchParams.get(filter.key);
    if (value !== null && filter.options.some(o => o.value === value)) filters[filter.key] = value;
  }

  const sortKey = searchParams.get("sort");
  const order = searchParams.get("order");
  const sort: DataTableSort = {
    key: sortKey !== null && sortable(config).includes(sortKey) ? sortKey : config.defaultSort.key,
    order: order === "asc" || order === "desc" ? order : config.defaultSort.order,
  };

  const page = Number(searchParams.get("page"));
  const perPage = Number(searchParams.get("per_page"));
  return {
    q: searchParams.get("q") ?? "",
    filters,
    sort,
    page: Number.isInteger(page) && page >= 1 ? page : 1,
    perPage: (PER_PAGE_OPTIONS as readonly number[]).includes(perPage) ? (perPage as PerPage) : DEFAULT_PER_PAGE,
  };
}

/**
 * 状態をURLのクエリに書く。初めの値（1ページ目、初めの並べ替え、絞り込みなし、50件）は書かない。
 * データテーブルが持たないキー（`tab` など）は、base から引き継ぐ
 */
export function writeDataTableQuery(base: URLSearchParams, query: DataTableQuery, config: DataTableQueryConfig): URLSearchParams {
  const filterKeys = (config.filters ?? []).map(f => f.key);
  const next = new URLSearchParams();
  for (const [key, value] of base) {
    if (!RESERVED.includes(key) && !filterKeys.includes(key)) next.append(key, value);
  }
  if (query.q !== "") next.set("q", query.q);
  for (const key of filterKeys) {
    const value = query.filters[key];
    if (value !== undefined) next.set(key, value);
  }
  if (query.sort.key !== config.defaultSort.key || query.sort.order !== config.defaultSort.order) {
    next.set("sort", query.sort.key);
    next.set("order", query.sort.order);
  }
  if (query.page > 1) next.set("page", String(query.page));
  if (query.perPage !== DEFAULT_PER_PAGE) next.set("per_page", String(query.perPage));
  return next;
}

/** 検索か絞り込みを、1つでもかけているか */
export function hasConditions(query: DataTableQuery): boolean {
  return query.q !== "" || Object.keys(query.filters).length > 0;
}

/** 絞り込みのキーが、データテーブルの持つクエリのキーとぶつかるか */
export function isReservedKey(key: string): boolean {
  return RESERVED.includes(key);
}
