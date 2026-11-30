import { useSyncExternalStore } from "react";
import type { StatusVariant } from "../../../components/index.js";

// 見本のデータ。docs/scenario.md のシナリオ（前回の議事録を確かめる、下書きを共有する、ゴミ箱を片付ける）から、
// 一覧、詳細、ゴミ箱に出す情報だけを持たせる。外の API は呼ばず、ページを開いている間だけメモリに持つ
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

export interface TrashItem extends DocumentItem {
  /** ゴミ箱に移した日。ISO 8601 の日付 */
  deletedAt: string;
}

// 見本の「今日」。日付を固定し、スクリーンショットが撮るたびに変わらないようにする
const today = "2026-11-28";

const pinned: DocumentItem[] = [
  { id: 42, title: "週次の定例の議事録", status: "draft", updatedAt: "2026-11-24", body: "決まったこと：次のリリースは12月8日にする。", sharedWith: [] },
  { id: 41, title: "週次の定例の議事録（11月17日）", status: "shared", updatedAt: "2026-11-17", body: "決まったこと：検査の結果をPRに書く。", sharedWith: ["開発チーム"] },
  { id: 40, title: "デザインの決まりの見直し", status: "shared", updatedAt: "2026-11-12", body: "ボタンの hover の色を見直す。", sharedWith: ["開発チーム", "デザインチーム"] },
  { id: 39, title: "リリースの手順", status: "draft", updatedAt: "2026-11-05", body: "版を上げてから、変更履歴を書く。", sharedWith: [] },
];

// ページ送りを確かめるために、1ページ（既定の50件）に収まらない件数を作る。乱数は使わず、毎回同じデータにする
const topics = ["週次の定例の議事録", "顧客との打ち合わせの議事録", "設計の検討メモ", "障害の振り返り", "採用の面談の記録"];

function addDays(iso: string, days: number): string {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function monthDay(iso: string): string {
  const [, m, d] = iso.split("-").map(Number);
  return `${m}月${d}日`;
}

const generated: DocumentItem[] = Array.from({ length: 116 }, (_, i) => {
  const updatedAt = addDays("2026-11-03", -2 * i);
  const shared = i % 3 !== 0;
  return {
    id: 101 + i,
    title: `${topics[i % topics.length]}（${monthDay(updatedAt)}）`,
    status: shared ? "shared" : "draft",
    updatedAt,
    body: "見本の本文。",
    sharedWith: shared ? ["開発チーム"] : [],
  };
});

const initialTrash: TrashItem[] = [
  { id: 31, title: "週次の定例の議事録（下書きの写し）", status: "draft", updatedAt: "2026-11-20", deletedAt: "2026-11-27", body: "", sharedWith: [] },
  { id: 30, title: "使わなくなったリリースの手順", status: "shared", updatedAt: "2026-10-02", deletedAt: "2026-11-26", body: "", sharedWith: ["開発チーム"] },
  { id: 29, title: "顧客との打ち合わせの議事録（11月6日）", status: "shared", updatedAt: "2026-11-06", deletedAt: "2026-11-21", body: "", sharedWith: ["営業チーム"] },
  { id: 28, title: "デザインの決まりの見直し（古い版）", status: "draft", updatedAt: "2026-09-18", deletedAt: "2026-11-14", body: "", sharedWith: [] },
  { id: 27, title: "障害の振り返り（書きかけ）", status: "draft", updatedAt: "2026-11-01", deletedAt: "2026-11-10", body: "", sharedWith: [] },
  { id: 26, title: "採用の面談の記録（10月30日）", status: "shared", updatedAt: "2026-10-30", deletedAt: "2026-11-04", body: "", sharedWith: ["採用チーム"] },
];

interface State {
  documents: DocumentItem[];
  trash: TrashItem[];
}

const initialState: State = { documents: [...pinned, ...generated], trash: initialTrash };
let state: State = initialState;
const listeners = new Set<() => void>();

function update(next: State) {
  state = next;
  listeners.forEach(listener => listener());
}

/** 見本のデータを最初の状態に戻す。Storybook で、前のストーリーで消したり作ったりしたものを、次のストーリーに持ち越さない */
export function resetData() {
  if (state !== initialState) update(initialState);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** ドキュメントの一覧。変わるたびに、新しい配列を返す */
export function useDocuments(): DocumentItem[] {
  return useSyncExternalStore(subscribe, () => state.documents);
}

/** ゴミ箱の中身。変わるたびに、新しい配列を返す */
export function useTrash(): TrashItem[] {
  return useSyncExternalStore(subscribe, () => state.trash);
}

/** ドキュメントを作る（id を省く）か、直す。保存したドキュメントの id を返す */
export function saveDocument(values: { id?: number; title: string; body: string }): number {
  if (values.id !== undefined) {
    const id = values.id;
    update({ ...state, documents: state.documents.map(d => (d.id === id ? { ...d, title: values.title, body: values.body, updatedAt: today } : d)) });
    return id;
  }
  const id = Math.max(...state.documents.map(d => d.id), ...state.trash.map(d => d.id)) + 1;
  const created: DocumentItem = { id, title: values.title, body: values.body, status: "draft", updatedAt: today, sharedWith: [] };
  update({ ...state, documents: [created, ...state.documents] });
  return id;
}

/** ドキュメントをゴミ箱に移す */
export function moveToTrash(id: number) {
  const item = state.documents.find(d => d.id === id);
  if (!item) return;
  update({ documents: state.documents.filter(d => d.id !== id), trash: [{ ...item, deletedAt: today }, ...state.trash] });
}

/** ゴミ箱から、ドキュメントの一覧に戻す */
export function restoreFromTrash(ids: readonly number[]) {
  const restored = state.trash.filter(d => ids.includes(d.id)).map(({ deletedAt: _, ...item }) => item);
  update({ documents: [...restored, ...state.documents], trash: state.trash.filter(d => !ids.includes(d.id)) });
}

/** ゴミ箱から、完全に削除する */
export function deletePermanently(ids: readonly number[]) {
  update({ ...state, trash: state.trash.filter(d => !ids.includes(d.id)) });
}

export const statusLabel: Record<DocumentStatus, string> = { draft: "下書き", shared: "共有中" };

// 状態のバッジの色の唯一の参照元（docs/color.md）。下書きは目的（書き終えて共有する）にまだ届いていないので inactive にする
export const statusVariant = { draft: "inactive", shared: "info" } as const satisfies Record<DocumentStatus, StatusVariant>;

export function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${y}年${m}月${d}日`;
}
