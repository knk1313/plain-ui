import type { Meta, StoryObj } from "@storybook/react-vite";
import { cn } from "../../lib/cn.js";
import { hoverChartAt } from "../../test/chart.js";
import { StackedBar } from "./StackedBar.js";

const meta = {
  title: "グラフ/StackedBar",
  component: StackedBar,
  args: {
    label: "使っている容量の内訳",
    description: "容量の半分近くを、動画が使っています。",
    items: [
      { name: "動画", value: 46.2 },
      { name: "画像", value: 21.8 },
      { name: "文書", value: 12.4 },
      { name: "音声", value: 6.1 },
      { name: "その他", value: 3.5 },
    ],
    unit: "GB",
    valueLabel: "使っている容量",
    categoryLabel: "種類",
  },
  // 置いた場所の幅に合わせて描くので、カードの幅で確かめる。parameters.narrow で、スマートフォンの幅（320px）にする
  decorators: [
    (Story, { parameters }) => (
      <div className={cn("rounded-lg border bg-card p-4 text-card-foreground", parameters.narrow ? "max-w-xs" : "max-w-2xl")}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof StackedBar>;

export default meta;
type Story = StoryObj<typeof meta>;

// 段階を左から渡した順に並べ、凡例に名前と全体に対する割合を出す
export const Default: Story = { name: "段階が5つ" };

// 対応の状況ごとの件数。段階には順があるので、進む順に並べる
export const Status: Story = {
  name: "状況ごとの件数",
  args: {
    label: "問い合わせの対応の状況",
    description: "6割の問い合わせは、対応を終えています。",
    items: [
      { name: "対応を終えた", value: 186 },
      { name: "対応中", value: 74 },
      { name: "まだ対応していない", value: 50 },
    ],
    unit: "件",
    valueLabel: "問い合わせの数",
    categoryLabel: "状況",
  },
};

// 狭い幅（スマートフォンの幅）。凡例は折り返す
export const Narrow: Story = {
  name: "狭い幅",
  parameters: { narrow: true },
};

// 値のない段階（null）。棒に描かず、凡例、表、ツールチップに「値なし」と書く
export const Missing: Story = {
  name: "値のない段階",
  args: {
    description: "音声の容量は、集計を始める前のため取れていません。",
    items: [
      { name: "動画", value: 46.2 },
      { name: "画像", value: 21.8 },
      { name: "文書", value: 12.4 },
      { name: "音声", value: null },
    ],
  },
};

// 値が0件。図の代わりに文を出し、表への切り替えは出さない
export const Empty: Story = {
  name: "値が0件",
  args: {
    description: "ファイルを置くと、種類ごとの容量をここに表示します。",
    items: [],
    emptyMessage: "まだファイルがありません。",
  },
};

// 値の表に切り替えた状態
export const TableView: Story = {
  name: "値の表",
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "表で見る" }));
  },
};

// マウスを乗せて、ツールチップを出した状態（スクリーンショットにも使う）。2つ目の段階に乗せる
export const Hovered: Story = {
  name: "ツールチップを出した状態",
  play: async ({ canvasElement }) => {
    hoverChartAt(canvasElement, 0.6, 0.5);
  },
};
