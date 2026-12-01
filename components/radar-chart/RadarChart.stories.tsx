import type { Meta, StoryObj } from "@storybook/react-vite";
import { cn } from "../../lib/cn.js";
import { hoverRadarAxis } from "../../test/chart.js";
import { RadarChart } from "./RadarChart.js";

const meta = {
  title: "グラフ/RadarChart",
  component: RadarChart,
  args: {
    label: "評価の項目ごとの点数",
    description: "操作のしやすさと速さは高く、検索の正確さがいちばん低くなっています。",
    labels: ["操作のしやすさ", "速さ", "検索の正確さ", "共有のしやすさ", "見やすさ", "安定性"],
    series: [{ name: "今期", values: [4.5, 4.2, 2.8, 3.6, 4.0, 3.9] }],
    unit: "点",
    valueLabel: "評価の平均",
    categoryLabel: "評価の項目",
  },
  // 置いた場所の幅に合わせて描くので、カードの幅で確かめる。parameters.narrow で、スマートフォンの幅（320px）にする
  decorators: [
    (Story, { parameters }) => (
      <div className={cn("rounded-lg border bg-card p-4 text-card-foreground", parameters.narrow ? "max-w-xs" : "max-w-2xl")}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof RadarChart>;

export default meta;
type Story = StoryObj<typeof meta>;

// 系列が1つ。白黒の実線で描き、凡例は出さない
export const Single: Story = { name: "系列が1つ" };

// 系列が複数。色に加えて、線の種類と印の形で描き分ける。値のない項目（null）では線を切る
export const MultipleSeries: Story = {
  name: "系列が複数",
  args: {
    description: "今期は検索の正確さが上がりましたが、まだほかの項目より低くなっています。",
    series: [
      { name: "前期", values: [4.1, 4.0, 2.1, 3.5, 3.8, 3.7] },
      { name: "今期", values: [4.5, 4.2, 2.8, 3.6, 4.0, 3.9] },
      { name: "目標", values: [4.5, 4.5, 4.0, 4.0, null, 4.0] },
    ],
  },
};

// 系列が5つ。使える描き分けをすべて見る
export const FiveSeries: Story = {
  name: "系列が5つ",
  args: {
    label: "部署ごとの研修の受講率",
    description: "どの部署も情報セキュリティの受講率が高く、評価面談の研修が低くなっています。",
    labels: ["情報セキュリティ", "個人情報", "評価面談", "安全衛生", "コンプライアンス"],
    series: [
      { name: "営業部", values: [96, 90, 42, 70, 88] },
      { name: "開発部", values: [98, 85, 35, 62, 80] },
      { name: "総務部", values: [100, 95, 60, 90, 92] },
      { name: "人事部", values: [100, 100, 85, 80, 95] },
      { name: "経理部", values: [92, 88, 50, 75, 84] },
    ],
    unit: "%",
    valueLabel: "受講率",
    categoryLabel: "研修",
  },
};

// 狭い幅（スマートフォンの幅）。左右の項目の名前は、幅に収まらなければ切り詰める
export const Narrow: Story = {
  name: "狭い幅",
  args: MultipleSeries.args,
  parameters: { narrow: true },
};

// 項目が多く、名前が長い。名前は斜めにせず、収まらない名前は「…」で切り詰め、全文はツールチップと値の表で読む
export const LongLabels: Story = {
  name: "長いラベル",
  args: {
    label: "手順ごとの満足度",
    description: "ドキュメントを共有する手順の満足度が、ほかの手順より低くなっています。",
    labels: [
      "アカウントを作成する",
      "メールアドレスを確かめる",
      "プロフィールを入力する",
      "最初のドキュメントを作成する",
      "最初のドキュメントを共有する",
      "通知の設定を変える",
      "チームに招待する",
      "フォルダを整理する",
    ],
    series: [{ name: "満足度", values: [82, 76, 70, 74, 48, 66, 71, 69] }],
    unit: "%",
    valueLabel: "満足と答えた利用者の割合",
    categoryLabel: "手順",
  },
};

// 値が0件。図の代わりに文を出し、表への切り替えは出さない
export const Empty: Story = {
  name: "値が0件",
  args: {
    description: "絞り込みの条件を変えると、評価の項目ごとの点数をここに表示します。",
    series: [{ name: "今期", values: Array(6).fill(null) }],
    emptyMessage: "条件に一致する評価がありません。",
  },
};

// 値の表に切り替えた状態
export const TableView: Story = {
  name: "値の表",
  args: MultipleSeries.args,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "表で見る" }));
  },
};

// マウスを乗せて、ツールチップを出した状態（スクリーンショットにも使う）
export const Hovered: Story = {
  name: "ツールチップを出した状態",
  args: MultipleSeries.args,
  play: async ({ canvasElement }) => {
    hoverRadarAxis(canvasElement, 2, 6);
  },
};
