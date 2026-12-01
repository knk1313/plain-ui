import type { Meta, StoryObj } from "@storybook/react-vite";
import { cn } from "../../lib/cn.js";
import { hoverChartBand } from "../../test/chart.js";
import { FunnelChart } from "./FunnelChart.js";

const meta = {
  title: "グラフ/FunnelChart",
  component: FunnelChart,
  args: {
    label: "申し込みまでの流れ",
    description: "入力を始めた人のうち、確認の画面まで進んだのは約半分でした。",
    labels: ["料金のページを見た", "申し込みの入力を始めた", "確認の画面に進んだ", "申し込みを終えた"],
    values: [12480, 3120, 1560, 1248],
    unit: "人",
    valueLabel: "人数",
  },
  // 置いた場所の幅に合わせて描くので、カードの幅で確かめる。parameters.narrow で、スマートフォンの幅（320px）にする
  decorators: [
    (Story, { parameters }) => (
      <div className={cn("rounded-lg border bg-card p-4 text-card-foreground", parameters.narrow ? "max-w-xs" : "max-w-2xl")}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof FunnelChart>;

export default meta;
type Story = StoryObj<typeof meta>;

// 段階を上から順に並べ、数と、前の段階から進んだ割合を文字で添える
export const Default: Story = { name: "段階が4つ" };

// 狭い幅（スマートフォンの幅）。長い段階の名前は「…」で切り詰め、全文はツールチップと値の表で読む
export const Narrow: Story = {
  name: "狭い幅",
  parameters: { narrow: true },
};

// 値のない段階（null）。棒を描かず「値なし」と書き、その前後の割合は出さない
export const Missing: Story = {
  name: "値のない段階",
  args: {
    description: "確認の画面の数は、計測を始める前のため取れていません。",
    values: [12480, 3120, null, 1248],
  },
};

// 値が0件。図の代わりに文を出し、表への切り替えは出さない
export const Empty: Story = {
  name: "値が0件",
  args: {
    description: "申し込みを受け付けると、段階ごとの人数をここに表示します。",
    labels: [],
    values: [],
    emptyMessage: "まだ申し込みがありません。",
  },
};

// 値の表に切り替えた状態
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
    hoverChartBand(canvasElement, 2, 4, "y");
  },
};
