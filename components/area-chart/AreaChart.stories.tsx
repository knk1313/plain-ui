import type { Meta, StoryObj } from "@storybook/react-vite";
import { cn } from "../../lib/cn.js";
import { hoverChartBand } from "../../test/chart.js";
import { AreaChart } from "./AreaChart.js";

const months = ["4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月"];

const meta = {
  title: "グラフ/AreaChart",
  component: AreaChart,
  args: {
    label: "月ごとの保存した容量",
    description: "保存した容量は、4月から11月で約2倍に増えました。",
    labels: months,
    series: [{ name: "容量", values: [820, 910, 1030, 1120, 1240, 1380, 1520, 1690] }],
    unit: "GB",
    valueLabel: "保存した容量",
    categoryLabel: "月",
  },
  // 置いた場所の幅に合わせて描くので、カードの幅で確かめる。parameters.narrow で、スマートフォンの幅（320px）にする
  decorators: [
    (Story, { parameters }) => (
      <div className={cn("rounded-lg border bg-card p-4 text-card-foreground", parameters.narrow ? "max-w-xs" : "max-w-2xl")}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AreaChart>;

export default meta;
type Story = StoryObj<typeof meta>;

// 系列が1つ。白黒の線と薄い面で描き、凡例は出さない
export const Single: Story = { name: "系列が1つ" };

// 積み上げ。1つ目の系列を下にして積み上げ、いちばん上の縁が合計になる
export const Stacked: Story = {
  name: "積み上げ",
  args: {
    label: "種類ごとの保存した容量",
    description: "合計は約2倍に増え、増えた分の多くは画像です。",
    series: [
      { name: "文書", values: [420, 450, 470, 500, 520, 540, 560, 575] },
      { name: "画像", values: [210, 260, 330, 400, 480, 560, 640, 720] },
      { name: "動画", values: [120, 140, 160, 180, 200, 230, 240, 260] },
    ],
    stacked: true,
  },
};

// 積み上げずに重ねる。どの系列も0から塗り、面は薄くして後ろの系列を隠さない。値のない項目（null）では面と線を切る
export const Overlapping: Story = {
  name: "重ねる",
  args: {
    label: "窓口ごとの問い合わせ",
    description: "メールは横ばいで、チャットは6月から増え、10月にメールを超えました。",
    series: [
      { name: "メール", values: [310, 320, 300, 315, 305, 310, 300, 295] },
      { name: "チャット", values: [80, 95, 150, 190, null, 280, 330, 360] },
    ],
    unit: "件",
    valueLabel: "問い合わせの数",
  },
};

// 系列が5つの積み上げ。使える描き分けをすべて見る
export const FiveSeries: Story = {
  name: "系列が5つ",
  args: {
    label: "部署ごとの申請",
    description: "合計は第4四半期にいちばん多く、営業部が4割を占めています。",
    labels: ["第1四半期", "第2四半期", "第3四半期", "第4四半期"],
    series: [
      { name: "営業部", values: [42, 51, 48, 55] },
      { name: "開発部", values: [30, 28, 35, 33] },
      { name: "総務部", values: [18, 22, 20, 24] },
      { name: "人事部", values: [12, 15, 17, 14] },
      { name: "経理部", values: [8, 10, 9, 11] },
    ],
    unit: "件",
    valueLabel: "申請の数",
    categoryLabel: "四半期",
    stacked: true,
  },
};

// 狭い幅（スマートフォンの幅）。項目の名前が重なるときは間引き、帯が狭ければ点の印を省く
export const Narrow: Story = {
  name: "狭い幅",
  args: Stacked.args,
  parameters: { narrow: true },
};

// 値が0件。図の代わりに文を出し、表への切り替えは出さない
export const Empty: Story = {
  name: "値が0件",
  args: {
    description: "ドキュメントを保存すると、月ごとの容量をここに表示します。",
    series: [{ name: "容量", values: Array(8).fill(null) }],
    emptyMessage: "まだドキュメントがありません。",
  },
};

// 値の表に切り替えた状態。積み上げても、表には系列ごとの値を出す
export const TableView: Story = {
  name: "値の表",
  args: Stacked.args,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "表で見る" }));
  },
};

// マウスを乗せて、ツールチップを出した状態（スクリーンショットにも使う）
export const Hovered: Story = {
  name: "ツールチップを出した状態",
  args: Stacked.args,
  play: async ({ canvasElement }) => {
    hoverChartBand(canvasElement, 5, 8);
  },
};

// emphasis で、伝えたい1系列だけをアクセント色にし、残りを実線のグレーにする
export const Emphasis: Story = {
  name: "強調表示（emphasis）",
  args: {
    ...Overlapping.args,
    description: "チャットだけが、6月にかけて増えています。",
    emphasis: "チャット",
  },
};
