import type { Meta, StoryObj } from "@storybook/react-vite";
import { cn } from "../../lib/cn.js";
import { hoverChartBand } from "../../test/chart.js";
import { ComboChart } from "./ComboChart.js";

const meta = {
  title: "グラフ/ComboChart",
  component: ComboChart,
  args: {
    label: "月ごとの問い合わせと解決",
    description: "問い合わせは6月がいちばん多く、解決の数も同じ形で増えています。",
    labels: ["4月", "5月", "6月", "7月", "8月", "9月"],
    bars: [{ name: "問い合わせ", values: [120, 186, 243, 198, 172, 215] }],
    lines: [{ name: "解決", values: [96, 150, 201, 180, 160, 199] }],
    unit: "件",
    valueLabel: "問い合わせの数",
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
} satisfies Meta<typeof ComboChart>;

export default meta;
type Story = StoryObj<typeof meta>;

// 棒と折れ線の単位が同じ。値の軸は左の1つだけにする
export const SameUnit: Story = { name: "単位が同じ" };

// 棒と折れ線の単位が違う。折れ線の値の軸を右に置き、左右の軸の名前に系列の名前と単位を書く
export const DifferentUnits: Story = {
  name: "単位が違う",
  args: {
    label: "月ごとの問い合わせと解決率",
    description: "問い合わせが増えた6月も、解決率は80%を保っています。",
    bars: [{ name: "問い合わせ", values: [120, 186, 243, 198, 172, 215] }],
    lines: [{ name: "解決率", values: [80, 81, 83, 91, 93, 93] }],
    unit: "件",
    lineUnit: "%",
  },
};

// 棒と折れ線が複数。棒は模様、折れ線は線の種類と印の形で描き分け、棒の後の順で色を使う
export const MultipleSeries: Story = {
  name: "系列が複数",
  args: {
    label: "窓口ごとの問い合わせと平均の待ち時間",
    description: "チャットの問い合わせが増えた6月から、平均の待ち時間が延びています。",
    bars: [
      { name: "メール", values: [80, 112, 140, 120, 98, 130] },
      { name: "チャット", values: [10, 30, 51, 38, 36, 44] },
    ],
    lines: [
      { name: "電話の待ち時間", values: [3.2, 3.5, 5.1, 4.8, 4.0, 4.4] },
      { name: "チャットの待ち時間", values: [1.0, 1.4, 2.6, 2.2, 2.0, 2.1] },
    ],
    unit: "件",
    lineUnit: "分",
  },
};

// 値のない項目。棒は描かず、折れ線は線を切る
export const MissingValues: Story = {
  name: "値のない項目",
  args: {
    ...DifferentUnits.args,
    description: "7月は集計の不具合で、解決率の値がありません。",
    lines: [{ name: "解決率", values: [80, 81, 83, null, 93, 93] }],
  },
};

// 狭い幅（スマートフォンの幅）。左右の軸の名前が並ばないときは折り返し、項目の名前は間引いて出す
export const Narrow: Story = {
  name: "狭い幅",
  args: {
    ...DifferentUnits.args,
    labels: ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"],
    bars: [{ name: "問い合わせ", values: [98, 104, 110, 120, 186, 243, 198, 172, 215, 230, 1204, 260] }],
    lines: [{ name: "解決率", values: [88, 87, 85, 80, 81, 83, 91, 93, 93, 92, 64, 90] }],
    description: "11月は問い合わせが1,000件を超え、解決率が64%に下がりました。",
  },
  parameters: { narrow: true },
};

// 値が0件。図の代わりに文を出し、表への切り替えは出さない
export const Empty: Story = {
  name: "値が0件",
  args: {
    description: "問い合わせを受け付けると、月ごとの数と解決率をここに表示します。",
    labels: [],
    bars: [{ name: "問い合わせ", values: [] }],
    lines: [{ name: "解決率", values: [] }],
    lineUnit: "%",
    emptyMessage: "まだ問い合わせがありません。",
  },
};

// 値の表に切り替えた状態。値は系列ごとの単位で書く
export const TableView: Story = {
  name: "値の表",
  args: DifferentUnits.args,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "表で見る" }));
  },
};

// マウスを乗せて、ツールチップを出した状態（スクリーンショットにも使う）
export const Hovered: Story = {
  name: "ツールチップを出した状態",
  args: MultipleSeries.args,
  play: async ({ canvasElement }) => {
    hoverChartBand(canvasElement, 2, 6);
  },
};
