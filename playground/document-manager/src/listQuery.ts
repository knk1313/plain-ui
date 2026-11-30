import type { DocumentStatus } from "./data.js";

// ドキュメントの一覧の状態（検索、絞り込み、並べ替え、ページ、1ページの件数）を、URL のクエリと行き来させる。
// 画面の中の状態には持たず、表示するたびに URL から読む（docs/list.md の「一覧の状態とURL」、LIST-003）

export type SortKey = "updated" | "title";
export type SortOrder = "asc" | "desc";

export const perPageOptions = [25, 50, 100] as const;
export type PerPage = (typeof perPageOptions)[number];

export interface ListQuery {
  /** 検索の語（q） */
  q: string;
  /** 状態の絞り込み（status）。絞り込まないときは "" */
  status: DocumentStatus | "";
  sort: SortKey;
  order: SortOrder;
  /** 1から数える */
  page: number;
  /** 1ページの件数（per_page） */
  perPage: PerPage;
}

// 初めの値。クエリに書かず、メニューから開いたときと条件をすべて解除したときに、同じ URL になるようにする
export const defaultQuery: ListQuery = { q: "", status: "", sort: "updated", order: "desc", page: 1, perPage: 50 };

export function parseListQuery(params: URLSearchParams): ListQuery {
  const status = params.get("status");
  const sort = params.get("sort");
  const order = params.get("order");
  const page = Number(params.get("page"));
  const perPage = Number(params.get("per_page"));
  return {
    q: params.get("q") ?? "",
    status: status === "draft" || status === "shared" ? status : "",
    sort: sort === "title" ? "title" : "updated",
    order: order === "asc" ? "asc" : order === "desc" ? "desc" : sort === "title" ? "asc" : "desc",
    page: Number.isInteger(page) && page >= 1 ? page : 1,
    // 25、50、100 のほかの値は、既定の50件として読む
    perPage: (perPageOptions as readonly number[]).includes(perPage) ? (perPage as PerPage) : defaultQuery.perPage,
  };
}

/** 一覧の URL（# の後ろ）を作る。初めの値は書かない */
export function listHref(query: ListQuery): string {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.status) params.set("status", query.status);
  if (query.sort !== defaultQuery.sort || query.order !== defaultQuery.order) {
    params.set("sort", query.sort);
    params.set("order", query.order);
  }
  if (query.page > 1) params.set("page", String(query.page));
  if (query.perPage !== defaultQuery.perPage) params.set("per_page", String(query.perPage));
  const search = params.toString();
  return search ? `/documents?${search}` : "/documents";
}

/**
 * 条件を変えた後の状態。page のほかを変えたときは、1ページ目に戻す（docs/list.md の LIST-004）
 */
export function changeQuery(query: ListQuery, change: Partial<ListQuery>): ListQuery {
  return { ...query, ...change, page: change.page ?? 1 };
}
