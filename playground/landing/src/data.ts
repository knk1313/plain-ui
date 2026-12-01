import { addDays } from "../../../lib/date.js";
import type { NotificationCenterItem, TaskAssignee } from "../../../components/index.js";

// ランディングページのカードに出す、架空のデータ。実在の人や会社の名前は使わない

/** Storybook のページへのリンク。Storybook は、公開するサイトの storybook/ に置く（.github/workflows/storybook.yml） */
export function storyHref(id: string): string {
  return `${import.meta.env.BASE_URL}storybook/?path=/story/${id}`;
}

/** カードに並べる部品と、その Storybook のストーリーの id（storybook-static/index.json の id） */
export const stories = {
  StatCard: "ブロック-statcard--increase",
  BarChart: "グラフ-barchart--single",
  BarList: "グラフ-barlist--default",
  Calendar: "操作と入力-calendar--default",
  DatePicker: "操作と入力-datepicker--default",
  Card: "まとめ方と切り替え-card--default",
  NotificationCenter: "ブロック-notificationcenter--default",
  Sidebar: "ナビゲーション-sidebar--with-drawer",
  NavGroup: "ナビゲーション-navgroup--menu",
  TaskList: "ブロック-tasklist--default",
  Radio: "操作と入力-radio--default",
  Slider: "操作と入力-slider--default",
  Field: "操作と入力-field--default",
  AuthCard: "ブロック-authcard--login",
  Button: "操作と入力-button--primary",
  ButtonGroup: "まとめ方と切り替え-buttongroup--default",
  DataTable: "表-datatable--default",
  Badge: "通知と状態-badge--shared",
  Avatar: "表示-avatar--with-image",
  Pagination: "一覧の操作-pagination--default",
  Select: "操作と入力-select--default",
  SearchField: "操作と入力-searchfield--default",
} as const;

export type StoryName = keyof typeof stories;

/** 画面の見本（playground/screens）へのリンク。公開するサイトの screens/ に置く（.github/workflows/storybook.yml）。画面は # の後ろで開く */
export function screenHref(hash: string): string {
  return `${import.meta.env.BASE_URL}screens/#${hash}`;
}

/** 部品で組んだ画面の見本（#165）。画面の見本のアプリで、画面ごとに開く URL の # の後ろ（playground/screens/src/App.tsx） */
export const screens = [
  { name: "ダッシュボード", hash: "/dashboard/home" },
  { name: "プロジェクトのボード", hash: "/board" },
  { name: "プロフィール", hash: "/profile/person" },
  { name: "チャットの始めの画面", hash: "/chat" },
  { name: "複数のエージェントとのチャット", hash: "/agents" },
  { name: "画像の生成", hash: "/image" },
];

/** 曜日ごとの問い合わせ（今週） */
export const weekdays = ["月", "火", "水", "木", "金", "土", "日"];
export const inquiries = [182, 214, 196, 238, 205, 64, 41];

/** よく見られたドキュメント（今週）。値の大きい順に並べ、まとめた項目は末尾に置く */
export const popularDocuments = [
  { name: "新しいメンバーの手引き", value: 312 },
  { name: "週次の定例の議事録", value: 248 },
  { name: "経費の申請のしかた", value: 176 },
  { name: "デザインの決まりの見直し", value: 121 },
  { name: "その他", value: 87 },
];

/** 知らせ。新しい順に並べる */
export function initialNotifications(now: Date): NotificationCenterItem[] {
  const minutesAgo = (minutes: number) => new Date(now.getTime() - minutes * 60 * 1000);
  return [
    {
      id: "n-3",
      unread: true,
      href: "#notifications",
      title: "「新しいメンバーの手引き」にコメントが付きました。",
      body: "第3章の手順を、今の画面に合わせて直してください。",
      time: minutesAgo(5),
    },
    {
      id: "n-2",
      unread: true,
      href: "#notifications",
      title: "「週次の定例の議事録」が共有されました。",
      time: minutesAgo(50),
    },
    { id: "n-1", href: "#notifications", title: "書き出しが終わりました。", time: minutesAgo(26 * 60) },
  ];
}

export interface Task {
  id: number;
  title: string;
  completed: boolean;
  due?: Date;
  assignee?: TaskAssignee;
}

/** タスク。期限切れと期限内を見せるため、期限は開いた日から数える */
export function initialTasks(today: Date): Task[] {
  return [
    { id: 1, title: "週次の定例の議事録を共有する", completed: false, due: addDays(today, -1), assignee: { name: "青木 遥" } },
    { id: 2, title: "経費の申請のしかたを見直す", completed: false, due: addDays(today, 2), assignee: { name: "森 健" } },
    { id: 3, title: "新しいメンバーの手引きを更新する", completed: true, due: addDays(today, -3), assignee: { name: "青木 遥" } },
  ];
}

export type DocumentStatus = "draft" | "shared";

export interface DocumentRow {
  id: string;
  title: string;
  status: DocumentStatus;
  owner: string;
  updatedAt: string;
}

const titles = ["週次の定例の議事録", "経費の申請のしかた", "新しいメンバーの手引き", "デザインの決まりの見直し", "四半期の振り返り"];
const owners = ["青木 遥", "森 健", "石田 葵", "小野 蓮"];

/** 表に並べるドキュメント。ページ送りを見せるため、1ページの件数（25件）より多くする */
export const documents: DocumentRow[] = Array.from({ length: 32 }, (_, i) => ({
  id: String(i + 1),
  title: `${titles[i % titles.length]}（${i + 1}）`,
  status: i % 3 === 0 ? "draft" : "shared",
  owner: owners[i % owners.length],
  updatedAt: `2026-${String(11 - (i % 6)).padStart(2, "0")}-${String((i % 27) + 1).padStart(2, "0")}`,
}));
