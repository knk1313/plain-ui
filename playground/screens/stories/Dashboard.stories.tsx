import type { Meta, StoryObj } from "@storybook/react-vite";
import { App } from "../src/App.js";

// 画面の見本（#165）のダッシュボード。playground/screens/src/ の App をそのまま描き、開く画面は parameters の hash で決める
const meta = {
  title: "見本のページ/ダッシュボード",
  component: App,
  // 画面全体を描くので、ストーリーの周りの余白を外す
  parameters: { padding: false, hash: "/dashboard/home" },
} satisfies Meta<typeof App>;

export default meta;
type Story = StoryObj<typeof meta>;

// 統計カード、円形の進み（3重のリング）、タスクリスト、貢献の記録、メーター
export const Home: Story = { name: "ホーム" };

// 棒グラフ、サンキー図、段階の横棒、メーター、入出金の一覧
export const Money: Story = { name: "お金", parameters: { hash: "/dashboard/money" } };

// ファネルチャート、折れ線グラフ、ゲージ（円形の進みの半円）、棒リスト
export const Marketing: Story = { name: "マーケティング", parameters: { hash: "/dashboard/marketing" } };

// 段階の横棒、棒グラフ、入社の予定の一覧、メーター
export const People: Story = { name: "人事", parameters: { hash: "/dashboard/people" } };
