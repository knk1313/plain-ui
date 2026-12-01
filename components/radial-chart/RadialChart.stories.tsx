import type { Meta, StoryObj } from "@storybook/react-vite";
import { cn } from "../../lib/cn.js";
import { hoverChartAt } from "../../test/chart.js";
import { RadialChart } from "./RadialChart.js";

const meta = {
  title: "グラフ/RadialChart",
  component: RadialChart,
  args: {
    label: "今月の契約の目標",
    description: "今月の目標の8割まで進みました。",
    items: [{ name: "新規の契約", value: 32, max: 40 }],
    unit: "件",
    valueLabel: "契約の数",
  },
  // 置いた場所の幅に合わせて描くので、カードの幅で確かめる。parameters.narrow で、スマートフォンの幅（320px）にする
  decorators: [
    (Story, { parameters }) => (
      <div className={cn("rounded-lg border bg-card p-4 text-card-foreground", parameters.narrow ? "max-w-xs" : "max-w-2xl")}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof RadialChart>;

export default meta;
type Story = StoryObj<typeof meta>;

// リングが1つ。真ん中に数値と目標を書く
export const Default: Story = { name: "リングが1つ" };

// リングを3重に重ねる。外側から系列の色で塗り、凡例に名前と数値を出す。単位はリングごとに渡せる
export const Rings: Story = {
  name: "3重のリング",
  args: {
    label: "今日の活動",
    description: "立った時間は目標に届き、運動の時間はあと10分です。",
    items: [
      { name: "消費カロリー", value: 420, max: 600, unit: "kcal" },
      { name: "運動の時間", value: 20, max: 30, unit: "分" },
      { name: "立った時間", value: 12, max: 12, unit: "時間" },
    ],
    unit: undefined,
    valueLabel: "今日の値",
  },
};

// ゲージ。半円の弧を今の値まで塗り、真ん中に数値を書く。針は描かない
export const Gauge: Story = {
  name: "ゲージ（半円）",
  args: {
    label: "サポートの満足度",
    description: "満足度は72点で、先月より4点上がりました。",
    items: [{ name: "満足度", value: 72 }],
    shape: "half",
    unit: "点",
    valueLabel: "満足度",
    maxLabel: "満点",
  },
};

// 目標を超えた値。弧は1周で止め、数値と割合で超えた量を読む
export const Over: Story = {
  name: "目標を超えた値",
  args: {
    description: "今月は目標を2割上回りました。",
    items: [{ name: "新規の契約", value: 48, max: 40 }],
  },
};

// 狭い幅（スマートフォンの幅）
export const Narrow: Story = {
  name: "狭い幅",
  parameters: { narrow: true },
  args: Rings.args,
};

// 値が0件。図の代わりに文を出し、表への切り替えは出さない
export const Empty: Story = {
  name: "値が0件",
  args: {
    description: "契約を記録すると、目標までの進みをここに表示します。",
    items: [{ name: "新規の契約", value: null, max: 40 }],
    emptyMessage: "まだ契約の記録がありません。",
  },
};

// 値の表に切り替えた状態
export const TableView: Story = {
  name: "値の表",
  args: Rings.args,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "表で見る" }));
  },
};

// マウスを乗せて、ツールチップを出した状態（スクリーンショットにも使う）。いちばん外のリングの真上に乗せる
export const Hovered: Story = {
  name: "ツールチップを出した状態",
  args: Rings.args,
  play: async ({ canvasElement }) => {
    hoverChartAt(canvasElement, 0.5, 0.03);
  },
};
