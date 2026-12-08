import type { Meta, StoryObj } from "@storybook/react-vite";
import { cn } from "../../lib/cn.js";
import { hoverChartBand } from "../../test/chart.js";
import { DumbbellChart } from "./DumbbellChart.js";

const meta = {
  title: "グラフ/DumbbellChart",
  component: DumbbellChart,
  args: {
    label: "施策ごとの満足度の変化",
    description: "施策Bは、ほかより大きく満足度が伸びました。",
    items: [
      { label: "施策A", start: 62, end: 70 },
      { label: "施策B", start: 48, end: 76 },
      { label: "施策C", start: 70, end: 68 },
      { label: "施策D", start: 55, end: 60 },
    ],
    startLabel: "施策前",
    endLabel: "施策後",
    unit: "点",
    valueLabel: "満足度",
    categoryLabel: "施策",
  },
  // 置いた場所の幅に合わせて描くので、カードの幅で確かめる。parameters.narrow で、スマートフォンの幅（320px）にする
  decorators: [
    (Story, { parameters }) => (
      <div className={cn("rounded-lg border bg-card p-4 text-card-foreground", parameters.narrow ? "max-w-xs" : "max-w-2xl")}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof DumbbellChart>;

export default meta;
type Story = StoryObj<typeof meta>;

// 基本の形。開始と終了の2点を、形と色（白黒・ブルー）で描き分け、線でつなぐ
export const Default: Story = { name: "基本の形" };

// 開始か終了のどちらかがない項目。線を引かず、ある方の点だけを描く
export const PartialValues: Story = {
  name: "片方の値がない項目",
  args: {
    items: [
      { label: "施策A", start: 62, end: 70 },
      { label: "施策B（今期から）", start: null, end: 76 },
      { label: "施策C（今期で終了）", start: 70, end: null },
    ],
  },
};

// 項目が多い。図の高さは、項目の数に合わせて決まる
export const ManyItems: Story = {
  name: "項目が多い",
  args: {
    label: "部署ごとの残業時間の変化",
    description: "開発部は、ほかの部署より残業が大きく減りました。",
    items: [
      { label: "営業部", start: 18, end: 15 },
      { label: "開発部", start: 32, end: 12 },
      { label: "総務部", start: 10, end: 9 },
      { label: "人事部", start: 14, end: 11 },
      { label: "経理部", start: 16, end: 14 },
      { label: "広報部", start: 8, end: 10 },
    ],
    startLabel: "施策前",
    endLabel: "施策後",
    unit: "時間",
    valueLabel: "残業時間",
    categoryLabel: "部署",
  },
};

// 狭い幅（スマートフォンの幅）。長い項目の名前は切り詰め、全文はツールチップと値の表で読む
export const Narrow: Story = {
  name: "狭い幅",
  args: {
    label: "フォルダごとのアクセス数の変化",
    description: "契約書のフォルダへのアクセスが、大きく増えました。",
    items: [
      { label: "2026年度の契約書と覚書", start: 120, end: 410 },
      { label: "社内規程と運用マニュアル", start: 80, end: 96 },
      { label: "会議の議事録", start: 60, end: 54 },
    ],
    startLabel: "先月",
    endLabel: "今月",
    unit: "件",
    valueLabel: "アクセス数",
    categoryLabel: "フォルダ",
  },
  parameters: { narrow: true },
};

// 値が0件。図の代わりに文を出し、表への切り替えは出さない
export const Empty: Story = {
  name: "値が0件",
  args: {
    description: "施策を登録すると、満足度の変化をここに表示します。",
    items: [],
    emptyMessage: "まだ施策がありません。",
  },
};

// 値の表に切り替えた状態。変化量の列を添える
export const TableView: Story = {
  name: "値の表",
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "表で見る" }));
  },
};

// マウスを乗せて、ツールチップを出した状態（スクリーンショットにも使う）
export const Hovered: Story = {
  name: "ツールチップを出した状態",
  play: async ({ canvasElement }) => {
    hoverChartBand(canvasElement, 1, 4, "y");
  },
};
