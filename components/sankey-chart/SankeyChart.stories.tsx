import type { Meta, StoryObj } from "@storybook/react-vite";
import { cn } from "../../lib/cn.js";
import { hoverChartAt } from "../../test/chart.js";
import { SankeyChart } from "./SankeyChart.js";

const meta = {
  title: "グラフ/SankeyChart",
  component: SankeyChart,
  args: {
    label: "申し込みまでの経路",
    description: "検索から来た人が最も多く、その半分以上が申し込みを終えています。",
    links: [
      { source: "検索", target: "料金のページ", value: 4200 },
      { source: "広告", target: "料金のページ", value: 2600 },
      { source: "紹介", target: "料金のページ", value: 1100 },
      { source: "検索", target: "事例のページ", value: 1500 },
      { source: "広告", target: "事例のページ", value: 400 },
      { source: "料金のページ", target: "申し込み", value: 3100 },
      { source: "料金のページ", target: "離脱", value: 4800 },
      { source: "事例のページ", target: "申し込み", value: 700 },
      { source: "事例のページ", target: "離脱", value: 1200 },
    ],
    unit: "人",
    valueLabel: "人数",
    sourceLabel: "元",
    targetLabel: "先",
    height: 280,
  },
  // 置いた場所の幅に合わせて描くので、カードの幅で確かめる。parameters.narrow で、スマートフォンの幅（320px）にする
  decorators: [
    (Story, { parameters }) => (
      <div className={cn("rounded-lg border bg-card p-4 text-card-foreground", parameters.narrow ? "max-w-xs" : "max-w-2xl")}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SankeyChart>;

export default meta;
type Story = StoryObj<typeof meta>;

// 3つの段。項目は段の中の順に系列の色で塗り、流れは元の項目の色で薄く塗る
export const Default: Story = { name: "3つの段" };

// 2つの段。予算の配分のように、1つの元が分かれる流れ
export const TwoColumns: Story = {
  name: "2つの段",
  args: {
    label: "今期の予算の配分",
    description: "予算の半分を、開発に充てています。",
    links: [
      { source: "今期の予算", target: "開発", value: 6000 },
      { source: "今期の予算", target: "営業", value: 2800 },
      { source: "今期の予算", target: "サポート", value: 1700 },
      { source: "今期の予算", target: "管理", value: 1500 },
    ],
    unit: "万円",
    valueLabel: "金額",
    height: 240,
  },
};

// 狭い幅（スマートフォンの幅）。長い名前は「…」で切り詰め、全文はツールチップと値の表で読む
export const Narrow: Story = {
  name: "狭い幅",
  parameters: { narrow: true },
};

// 値が0件。図の代わりに文を出し、表への切り替えは出さない
export const Empty: Story = {
  name: "値が0件",
  args: {
    description: "訪問を計測すると、申し込みまでの経路をここに表示します。",
    links: [],
    emptyMessage: "まだ訪問の記録がありません。",
  },
};

// 値の表に切り替えた状態
export const TableView: Story = {
  name: "値の表",
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "表で見る" }));
  },
};

// マウスを乗せて、ツールチップを出した状態（スクリーンショットにも使う）。検索から料金のページへの流れに乗せる
export const Hovered: Story = {
  name: "ツールチップを出した状態",
  play: async ({ canvasElement }) => {
    hoverChartAt(canvasElement, 0.3, 0.15);
  },
};
