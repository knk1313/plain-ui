import type { StatusVariant } from "../../../components/index.js";

// 見本のデータ。docs/scenario.md のシナリオ（前回の議事録を確かめる、下書きを共有する）から、
// 一覧と詳細に出す情報だけを持たせる
export type DocumentStatus = "draft" | "shared";

export interface DocumentItem {
  id: number;
  title: string;
  status: DocumentStatus;
  /** ISO 8601 の日付 */
  updatedAt: string;
  body: string;
  sharedWith: string[];
}

export const documents: DocumentItem[] = [
  { id: 42, title: "週次の定例の議事録", status: "draft", updatedAt: "2026-11-24", body: "決まったこと：次のリリースは12月8日にする。", sharedWith: [] },
  { id: 41, title: "週次の定例の議事録（11月17日）", status: "shared", updatedAt: "2026-11-17", body: "決まったこと：検査の結果をPRに書く。", sharedWith: ["開発チーム"] },
  { id: 40, title: "デザインの決まりの見直し", status: "shared", updatedAt: "2026-11-12", body: "ボタンの hover の色を見直す。", sharedWith: ["開発チーム", "デザインチーム"] },
  { id: 39, title: "リリースの手順", status: "draft", updatedAt: "2026-11-05", body: "版を上げてから、変更履歴を書く。", sharedWith: [] },
];

export const statusLabel: Record<DocumentStatus, string> = { draft: "下書き", shared: "共有中" };

// 状態のバッジの色の唯一の参照元（docs/color.md）。下書きは目的（書き終えて共有する）にまだ届いていないので inactive にする
export const statusVariant = { draft: "inactive", shared: "info" } as const satisfies Record<DocumentStatus, StatusVariant>;

export function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${y}年${m}月${d}日`;
}
