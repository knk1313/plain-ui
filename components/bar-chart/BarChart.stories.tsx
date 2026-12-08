import type { Meta, StoryObj } from "@storybook/react-vite";
import { cn } from "../../lib/cn.js";
import { hoverChartBand } from "../../test/chart.js";
import { BarChart } from "./BarChart.js";

const meta = {
  title: "グラフ/BarChart",
  component: BarChart,
  args: {
    label: "月ごとの問い合わせ",
    description: "4月から6月にかけて、問い合わせが約2倍に増えました。",
    labels: ["4月", "5月", "6月", "7月", "8月", "9月"],
    series: [{ name: "問い合わせ", values: [120, 186, 243, 198, 172, 215] }],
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
} satisfies Meta<typeof BarChart>;

export default meta;
type Story = StoryObj<typeof meta>;

// 系列が1つ。白黒の棒で描き、凡例は出さない
export const Single: Story = { name: "系列が1つ" };

// 系列が複数。色に加えて、棒の模様で描き分ける
export const MultipleSeries: Story = {
  name: "系列が複数",
  args: {
    label: "窓口ごとの問い合わせ",
    description: "どの月もメールがいちばん多く、チャットは6月から増えています。",
    series: [
      { name: "メール", values: [80, 112, 140, 120, 98, 130] },
      { name: "電話", values: [30, 44, 52, 40, 38, 41] },
      { name: "チャット", values: [10, 30, 51, 38, 36, 44] },
    ],
  },
};

// 系列が5つ。使える描き分けをすべて見る
export const FiveSeries: Story = {
  name: "系列が5つ",
  args: {
    label: "部署ごとの申請",
    description: "どの四半期も営業部の申請がいちばん多くなっています。",
    labels: ["第1四半期", "第2四半期", "第3四半期"],
    series: [
      { name: "営業部", values: [42, 51, 48] },
      { name: "開発部", values: [30, 28, 35] },
      { name: "総務部", values: [18, 22, 20] },
      { name: "人事部", values: [12, 15, 17] },
      { name: "経理部", values: [8, 10, 9] },
    ],
    unit: undefined,
    valueLabel: "申請の数",
    categoryLabel: "四半期",
  },
};

// 狭い幅（スマートフォンの幅）。項目の名前が重なるときは、間引いて出す
export const Narrow: Story = {
  name: "狭い幅",
  args: {
    labels: ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"],
    series: [{ name: "問い合わせ", values: [98, 104, 110, 120, 186, 243, 198, 172, 215, 230, 1204, 260] }],
    description: "11月に、問い合わせが一時的に1,000件を超えました。",
  },
  parameters: { narrow: true },
};

// 値が0件。図の代わりに文を出し、表への切り替えは出さない
export const Empty: Story = {
  name: "値が0件",
  args: {
    description: "問い合わせを受け付けると、月ごとの数をここに表示します。",
    labels: [],
    series: [{ name: "問い合わせ", values: [] }],
    emptyMessage: "まだ問い合わせがありません。",
  },
};

// 項目の名前が長い。間引きと切り詰めで重ならないようにし、全文はツールチップと値の表で読む
export const LongLabels: Story = {
  name: "長いラベル",
  args: {
    label: "フォルダごとのドキュメント",
    description: "契約書のフォルダに、ドキュメントの半分が集まっています。",
    labels: ["2026年度の契約書と覚書", "社内規程と運用マニュアル", "会議の議事録", "プロジェクトの提案書と見積書", "その他"],
    series: [{ name: "ドキュメント", values: [412, 168, 120, 96, 24] }],
    unit: "件",
    valueLabel: "ドキュメントの数",
    categoryLabel: "フォルダ",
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
    hoverChartBand(canvasElement, 2, 6);
  },
};

// emphasis で、伝えたい1系列だけをアクセント色にし、残りをグレーにする
export const Emphasis: Story = {
  name: "強調表示（emphasis）",
  args: {
    ...MultipleSeries.args,
    description: "チャットだけが、6月にかけて増え続けています。",
    emphasis: "チャット",
  },
};

// diverging で、基準値（省いたときは0）からの正負を2色で塗り分ける
export const Diverging: Story = {
  name: "基準値からの発散（diverging）",
  args: {
    label: "設問ごとの賛否の差",
    description: "設問2だけ、反対が賛成を上回っています。",
    labels: ["設問1", "設問2", "設問3", "設問4"],
    series: [{ name: "賛成 - 反対", values: [32, -12, 8, 4] }],
    unit: "pt",
    valueLabel: "賛成と反対の差",
    categoryLabel: "設問",
    diverging: true,
  },
};

// tableToggle を false にすると、「表で見る」ボタンを出さず、図だけを出し続ける
export const TableToggleOff: Story = {
  name: "表への切り替えをオフ（tableToggle）",
  args: { ...MultipleSeries.args, tableToggle: false },
};

// title を false にすると、図の上の名前と説明を見た目から消す（画面の見出しで名前を出しているときなど）
export const TitleOff: Story = {
  name: "名前・説明の表示をオフ（title）",
  args: { ...MultipleSeries.args, title: false },
};

// diverging に baseline を渡すと、0ではなくその値を基準にして発散で描く
export const DivergingWithBaseline: Story = {
  name: "基準値を指定した発散",
  args: {
    label: "生徒ごとの得点",
    description: "合格ライン（60点）を下回っているのは、Dさんだけです。",
    labels: ["Aさん", "Bさん", "Cさん", "Dさん"],
    series: [{ name: "得点", values: [82, 68, 61, 45] }],
    unit: "点",
    valueLabel: "得点",
    categoryLabel: "生徒",
    diverging: true,
    baseline: 60,
  },
};

