import type { Meta, StoryObj } from "@storybook/react-vite";
import { cn } from "../../lib/cn.js";
import { hoverChartBand } from "../../test/chart.js";
import { LineChart } from "./LineChart.js";

const meta = {
  title: "グラフ/LineChart",
  component: LineChart,
  args: {
    label: "日ごとの利用者",
    description: "平日に多く、週末に少ない形が、2週続いています。",
    labels: ["11/16", "11/17", "11/18", "11/19", "11/20", "11/21", "11/22", "11/23", "11/24", "11/25", "11/26", "11/27", "11/28", "11/29"],
    series: [{ name: "利用者", values: [320, 1180, 1240, 1210, 1302, 1150, 410, 350, 1220, 1290, 1260, 1340, 1190, 430] }],
    unit: "人",
    valueLabel: "利用者の数",
    categoryLabel: "日付",
  },
  // 置いた場所の幅に合わせて描くので、カードの幅で確かめる。parameters.narrow で、スマートフォンの幅（320px）にする
  decorators: [
    (Story, { parameters }) => (
      <div className={cn("rounded-lg border bg-card p-4 text-card-foreground", parameters.narrow ? "max-w-xs" : "max-w-2xl")}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof LineChart>;

export default meta;
type Story = StoryObj<typeof meta>;

// 系列が1つ。白黒の実線で描き、凡例は出さない
export const Single: Story = { name: "系列が1つ" };

// 系列が複数。色に加えて、線の種類と印の形で描き分ける。値のない項目（null）では線を切る
export const MultipleSeries: Story = {
  name: "系列が複数",
  args: {
    label: "月ごとの容量",
    description: "画像の容量が増え続けていて、9月に文書の容量を超えました。",
    labels: ["4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月"],
    series: [
      { name: "文書", values: [420, 450, 470, 500, 520, 540, 560, 575] },
      { name: "画像", values: [210, 260, 330, 400, 480, 560, 640, 720] },
      { name: "動画", values: [120, 140, null, 180, 200, 230, 240, 260] },
    ],
    unit: "GB",
    valueLabel: "使っている容量",
    categoryLabel: "月",
  },
};

// 系列が5つ。使える描き分けをすべて見る
export const FiveSeries: Story = {
  name: "系列が5つ",
  args: {
    label: "部署ごとの申請",
    description: "どの四半期も営業部の申請がいちばん多くなっています。",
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
  },
};

// 値の軸を0より上から始める。量ではなく変化の形を読ませたいときだけ、使う側が選ぶ。端の線に省略の印を付ける
export const NonZeroBaseline: Story = {
  name: "0より上から始める",
  args: {
    label: "日ごとの応答時間の中央値",
    description: "11月20日から応答時間が延び始め、11月27日に元に戻りました。",
    labels: ["11/16", "11/17", "11/18", "11/19", "11/20", "11/21", "11/22", "11/23", "11/24", "11/25", "11/26", "11/27"],
    series: [{ name: "応答時間", values: [412, 418, 409, 415, 446, 468, 481, 476, 489, 472, 455, 420] }],
    unit: "ミリ秒",
    valueLabel: "応答時間の中央値",
    categoryLabel: "日付",
    includeZero: false,
  },
};

// 狭い幅（スマートフォンの幅）。項目の名前が重なるときは間引き、帯が狭ければ点の印を省く
export const Narrow: Story = {
  name: "狭い幅",
  parameters: { narrow: true },
};

// 値が0件。図の代わりに文を出し、表への切り替えは出さない
export const Empty: Story = {
  name: "値が0件",
  args: {
    description: "絞り込みの条件を変えると、日ごとの利用者をここに表示します。",
    series: [{ name: "利用者", values: Array(14).fill(null) }],
    emptyMessage: "条件に一致する利用者がいません。",
  },
};

// 項目の名前が長い。間引きと切り詰めで重ならないようにし、全文はツールチップと値の表で読む
export const LongLabels: Story = {
  name: "長いラベル",
  args: {
    label: "手順ごとの完了率",
    description: "アカウントの作成から、最初のドキュメントの共有までに、利用者の半分が離れています。",
    labels: ["アカウントを作成する", "メールアドレスを確かめる", "プロフィールを入力する", "最初のドキュメントを作成する", "最初のドキュメントを共有する"],
    series: [{ name: "完了率", values: [100, 86, 71, 58, 49] }],
    unit: "%",
    valueLabel: "完了した利用者の割合",
    categoryLabel: "手順",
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
    hoverChartBand(canvasElement, 5, 8);
  },
};

// emphasis で、伝えたい1系列だけをアクセント色にし、残りを実線のグレーにする
export const Emphasis: Story = {
  name: "強調表示（emphasis）",
  args: {
    ...MultipleSeries.args,
    description: "画像の容量だけが、増え続けています。",
    emphasis: "画像",
  },
};
