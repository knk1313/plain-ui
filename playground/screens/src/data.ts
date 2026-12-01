// 画面の見本で使う、架空のデータ。人の名前、会社、数値はすべて架空で、実在の人や組織とは関係がない。
// 撮った画像が日によって変わらないように、日付は決まった日（2026年12月1日）を基準にする

/** 見本の「今日」 */
export const today = new Date(2026, 11, 1);

/** 日ごとの値を、決まった式で作る（乱数を使わず、毎回同じ値にする）。週末は少なく、ところどころ記録のない日を置く */
export function dailyValues(start: Date, days: number, scale: number): (number | null)[] {
  return Array.from({ length: days }, (_, i) => {
    const day = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i).getDay();
    const wave = (Math.sin(i * 0.9) + Math.sin(i * 0.37) + 2) / 4;
    const base = Math.round(wave * scale);
    if (i % 47 === 13) return null;
    return day === 0 || day === 6 ? Math.round(base / 4) : base;
  });
}

// ---- ダッシュボード ----

export const months = ["6月", "7月", "8月", "9月", "10月", "11月"];

/** ホーム：チームの更新（6月1日から11月30日まで） */
export const activityStart = new Date(2026, 5, 1);
export const teamActivity = dailyValues(activityStart, 183, 24);

/** ホーム：今日のタスク */
export const todayTasks = [
  { id: "t1", title: "週次の定例の議事録を共有する", assignee: { name: "青木 遥" }, completed: true },
  { id: "t2", title: "12月の予算の案を見直す", assignee: { name: "石田 蓮" }, completed: false },
  { id: "t3", title: "問い合わせの返信の文例を足す", assignee: { name: "上野 結衣" }, completed: false },
  { id: "t4", title: "新しいメンバーの手引きを更新する", assignee: { name: "江口 湊" }, completed: false },
];

/** お金：月ごとの収入と支出（万円） */
export const income = [1080, 1120, 1050, 1160, 1154, 1240];
export const spending = [910, 940, 920, 960, 938, 980];

/** お金：11月のお金の流れ（万円）。収入の元から、支出の先と残った額へ分かれる */
export const moneyFlow = [
  { source: "サービスの利用料", target: "収入", value: 980 },
  { source: "導入の支援", target: "収入", value: 260 },
  { source: "収入", target: "人件費", value: 520 },
  { source: "収入", target: "広告費", value: 180 },
  { source: "収入", target: "外注費", value: 160 },
  { source: "収入", target: "家賃と設備", value: 120 },
  { source: "収入", target: "残った額", value: 260 },
];

/** お金：11月の支出の内訳（万円）。足し合わせると支出の合計になる */
export const spendingBreakdown = [
  { name: "人件費", value: 520 },
  { name: "広告費", value: 180 },
  { name: "外注費", value: 160 },
  { name: "家賃と設備", value: 120 },
];

/** お金：最近の入出金（万円）。入金は正、出金は負 */
export const transactions = [
  { id: "m1", name: "サービスの利用料（11月分）", date: new Date(2026, 10, 30), amount: 980 },
  { id: "m2", name: "広告の掲載料", date: new Date(2026, 10, 28), amount: -64 },
  { id: "m3", name: "導入の支援（北の窓製作所）", date: new Date(2026, 10, 25), amount: 120 },
  { id: "m4", name: "事務所の家賃", date: new Date(2026, 10, 25), amount: -96 },
  { id: "m5", name: "デザインの外注", date: new Date(2026, 10, 20), amount: -48 },
];

/** マーケティング：訪問から契約まで（人） */
export const funnelLabels = ["サイトを訪れた", "料金のページを見た", "登録した", "試用を始めた", "契約した"];
export const funnelValues = [48200, 9640, 1830, 1210, 286];

/** マーケティング：流入元ごとの訪問（人） */
export const trafficSeries = [
  { name: "検索", values: [18200, 19100, 18800, 20400, 21600, 22300] },
  { name: "SNS", values: [6200, 7400, 8100, 9800, 11200, 13400] },
  { name: "広告", values: [9800, 9400, 10200, 9900, 10600, 12500] },
];

/** マーケティング：よく見られたページ（回）。値の大きい順に並べ、まとめた項目は末尾に置く */
export const popularPages = [
  { name: "料金のページ", value: 12840 },
  { name: "導入の事例", value: 8610 },
  { name: "機能の一覧", value: 7420 },
  { name: "よくある質問", value: 4980 },
  { name: "その他", value: 3150 },
];

/** 人事：部署ごとの人数 */
export const departments = [
  { name: "開発", value: 34 },
  { name: "営業", value: 22 },
  { name: "マーケティング", value: 12 },
  { name: "管理", value: 10 },
  { name: "サポート", value: 8 },
];

/** 人事：月ごとの入社と退社（人） */
export const joined = [3, 2, 4, 1, 3, 5];
export const left = [1, 2, 1, 1, 0, 1];

/** 人事：12月の入社の予定 */
export const newMembers = [
  { id: "n1", name: "大野 陽菜", department: "開発", date: new Date(2026, 11, 1) },
  { id: "n2", name: "小川 律", department: "営業", date: new Date(2026, 11, 1) },
  { id: "n3", name: "川口 紬", department: "サポート", date: new Date(2026, 11, 15) },
];

// ---- プロジェクトのボード ----

export type ColumnId = "todo" | "doing" | "review" | "done";

/** 列。左から、作業の進む順に並べる */
export const columns: { id: ColumnId; name: string }[] = [
  { id: "todo", name: "未着手" },
  { id: "doing", name: "進行中" },
  { id: "review", name: "確認待ち" },
  { id: "done", name: "完了" },
];

export interface BoardTask {
  id: string;
  title: string;
  column: ColumnId;
  /** 作業の種類 */
  kind: string;
  assignee: string;
  due: Date;
}

export const initialBoardTasks: BoardTask[] = [
  { id: "b1", title: "料金のページの文言を見直す", column: "todo", kind: "文書", assignee: "上野 結衣", due: new Date(2026, 11, 12) },
  { id: "b2", title: "問い合わせの返信の文例を足す", column: "todo", kind: "サポート", assignee: "上野 結衣", due: new Date(2026, 11, 18) },
  { id: "b3", title: "年末の休みの案内を書く", column: "todo", kind: "文書", assignee: "江口 湊", due: new Date(2026, 11, 20) },
  { id: "b4", title: "設定の画面の入力の確かめ方をそろえる", column: "doing", kind: "開発", assignee: "青木 遥", due: new Date(2026, 11, 5) },
  { id: "b5", title: "12月の予算の案を見直す", column: "doing", kind: "経理", assignee: "石田 蓮", due: new Date(2026, 11, 4) },
  { id: "b6", title: "一覧の画面の読み込みを速くする", column: "review", kind: "開発", assignee: "青木 遥", due: new Date(2026, 11, 3) },
  { id: "b7", title: "新しいメンバーの手引きを更新する", column: "review", kind: "文書", assignee: "江口 湊", due: new Date(2026, 11, 2) },
  { id: "b8", title: "11月の請求書を送る", column: "done", kind: "経理", assignee: "石田 蓮", due: new Date(2026, 10, 30) },
  { id: "b9", title: "ログインの画面の不具合を直す", column: "done", kind: "開発", assignee: "青木 遥", due: new Date(2026, 10, 28) },
];

// ---- プロフィール ----

export const member = {
  name: "青木 遥",
  role: "プロダクトのデザイナー",
  team: "プロダクトのデザイン",
  location: "東京",
  email: "aoki@example.com",
  joinedAt: new Date(2023, 3, 3),
  bio: "画面の設計と、デザインの決まりの手入れを受け持っています。入力のしやすさと、読み上げで迷わない画面に関心があります。",
  skills: ["画面の設計", "デザインの決まり", "アクセシビリティ", "試作"],
};

/** 青木 遥さんの更新（9月1日から11月30日まで） */
export const memberActivityStart = new Date(2026, 8, 1);
export const memberActivity = dailyValues(memberActivityStart, 91, 8);

export const assistant = {
  name: "Plain アシスタント",
  summary: "ワークスペースのドキュメントとタスクを読んで、要約や下書きを手伝うAIです。",
  owner: "石田 蓮",
  updatedAt: new Date(2026, 10, 20),
  instructions:
    "社内の決まりに沿って、短く、です・ます調で答えてください。分からないことは推測で答えず、分からないと伝えてください。ドキュメントを引くときは、題を添えてください。",
  strengths: ["長いドキュメントの要約", "議事録や案内の下書き", "タスクの洗い出し", "問い合わせの返信の文案"],
  tools: [
    { name: "ドキュメントを読む", description: "ワークスペースの、共有中のドキュメントを読みます。下書きは読みません。" },
    { name: "タスクを作る", description: "頼まれたときだけ、プロジェクトのボードにタスクを足します。" },
    { name: "ウェブを検索する", description: "公開されているページを検索し、出典を添えて答えます。" },
  ],
  /** 今月の使った量と上限（回） */
  usage: { used: 31200, limit: 50000 },
};

// ---- チャットの始めの画面 ----

/** 話題の候補。押すと、入力欄にその文を入れる */
export const suggestions = [
  "今週の議事録を要約する",
  "12月の予算の案を作る",
  "新しいメンバーへの案内を書く",
  "問い合わせの返信の下書きを作る",
];
