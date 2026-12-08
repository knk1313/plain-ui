import type { Meta, StoryObj } from "@storybook/react-vite";
import { cn } from "../../lib/cn.js";
import { hoverChartCell } from "../../test/chart.js";
import { HeatmapChart } from "./HeatmapChart.js";

const days = ["月曜日", "火曜日", "水曜日", "木曜日", "金曜日", "土曜日", "日曜日"];

const meta = {
  title: "グラフ/HeatmapChart",
  component: HeatmapChart,
  args: {
    label: "曜日と時間帯ごとの問い合わせ",
    description: "平日の9時から12時に問い合わせが集まり、週末はどの時間帯も少なくなっています。",
    labels: ["0時〜", "3時〜", "6時〜", "9時〜", "12時〜", "15時〜", "18時〜", "21時〜"],
    series: [
      { name: "月曜日", values: [2, 0, 8, 46, 38, 31, 14, 6] },
      { name: "火曜日", values: [1, 1, 7, 41, 35, 29, 12, 5] },
      { name: "水曜日", values: [3, 0, 9, 39, 33, 27, 13, 7] },
      { name: "木曜日", values: [2, 1, 6, 37, 30, 26, 11, 4] },
      { name: "金曜日", values: [1, 0, 7, 35, 32, 24, 18, 9] },
      { name: "土曜日", values: [4, 2, 3, 9, 12, 10, 8, 6] },
      { name: "日曜日", values: [3, 1, 2, 6, 9, 8, 7, 5] },
    ],
    unit: "件",
    valueLabel: "問い合わせの数",
    seriesLabel: "曜日",
  },
  // 置いた場所の幅に合わせて描くので、カードの幅で確かめる。parameters.narrow で、スマートフォンの幅（320px）にする
  decorators: [
    (Story, { parameters }) => (
      <div className={cn("rounded-lg border bg-card p-4 text-card-foreground", parameters.narrow ? "max-w-xs" : "max-w-2xl")}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof HeatmapChart>;

export default meta;
type Story = StoryObj<typeof meta>;

// セルに値を書き、凡例に段と値の範囲を出す
export const Default: Story = { name: "基本" };

// 値のないセルを含む。塗らずに枠だけを描き、凡例に「値なし」を足す
export const WithNull: Story = {
  name: "値のないセル",
  args: {
    label: "フォルダと月ごとの更新",
    description: "契約書のフォルダは、どの月も更新がいちばん多くなっています。",
    labels: ["4月", "5月", "6月", "7月", "8月", "9月"],
    series: [
      { name: "契約書", values: [120, 186, 243, 198, 172, 215] },
      { name: "社内規程", values: [12, 30, 18, null, 9, 14] },
      { name: "議事録", values: [64, 58, 71, 80, 22, 66] },
      { name: "プロジェクトの提案書と見積書", values: [null, null, 40, 52, 47, 61] },
    ],
    unit: "件",
    valueLabel: "更新の数",
    seriesLabel: "フォルダ",
    height: 200,
  },
};

// 狭い幅（スマートフォンの幅）。値がセルに収まらないときは、どのセルにも書かず、ツールチップと値の表で読む
export const Narrow: Story = {
  name: "狭い幅",
  args: {
    labels: Array.from({ length: 24 }, (_, i) => `${i}時`),
    series: days.map((name, d) => ({
      name,
      values: Array.from({ length: 24 }, (_, h) => (h >= 9 && h < 18 ? (d < 5 ? 30 + ((h * 7 + d * 3) % 20) : 8 + (h % 5)) : (h + d) % 4)),
    })),
    description: "平日の日中に問い合わせが集まっています。",
  },
  parameters: { narrow: true },
};

// 値が0件。図の代わりに文を出し、表への切り替えは出さない
export const Empty: Story = {
  name: "値が0件",
  args: {
    description: "問い合わせを受け付けると、曜日と時間帯ごとの数をここに表示します。",
    series: days.map(name => ({ name, values: Array.from({ length: 8 }, () => null) })),
    emptyMessage: "まだ問い合わせがありません。",
  },
};

// 値の表に切り替えた状態。行と列は図と同じ向きにする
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
    hoverChartCell(canvasElement, 3, 8, 0, 7);
  },
};

// integer を指定すると、段の幅を整数にする。会話の件数のように、値が整数だけを取るときに使う
export const Integer: Story = {
  name: "段を整数にする（integer）",
  args: {
    label: "部署ごとの対応件数",
    description: "営業部が、どの日も対応件数がいちばん多くなっています。",
    labels: ["月", "火", "水", "木", "金"],
    series: [
      { name: "営業部", values: [0, 1, 2, 1, 2] },
      { name: "開発部", values: [1, 0, 1, 2, 1] },
    ],
    unit: "件",
    valueLabel: "対応件数",
    seriesLabel: "部署",
    integer: true,
  },
};

// tableRowLimit を指定すると、値の表に新しい行だけを残し、省いた数を書く
export const TableRowLimit: Story = {
  name: "表の行数の上限（tableRowLimit）",
  args: { tableRowLimit: 3 },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "表で見る" }));
  },
};
