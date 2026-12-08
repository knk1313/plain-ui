import type { Meta, StoryObj } from "@storybook/react-vite";
import { cn } from "../../lib/cn.js";
import { hoverChartAt } from "../../test/chart.js";
import { ContributionChart } from "./ContributionChart.js";

// 見本の値。乱数ではなく日の番号から決め、スクリーンショットが撮るたびに変わらないようにする。週末は少なくする
function sampleValues(start: Date, days: number): number[] {
  return Array.from({ length: days }, (_, i) => {
    const day = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i).getDay();
    const base = (i * 37 + (i % 11) * 13) % 17;
    return day === 0 || day === 6 ? base % 3 : base;
  });
}

const yearStart = new Date(2025, 11, 1);

const meta = {
  title: "グラフ/ContributionChart",
  component: ContributionChart,
  args: {
    label: "日ごとのドキュメントの更新",
    description: "平日はほぼ毎日更新し、週末の更新は少なくなっています。",
    start: yearStart,
    values: sampleValues(yearStart, 365),
    unit: "件",
    valueLabel: "更新の数",
  },
  // 置いた場所の幅に合わせて描くので、カードの幅で確かめる。1年を描くので広いカードにし、parameters.narrow で、スマートフォンの幅（320px）にする
  decorators: [
    (Story, { parameters }) => (
      <div className={cn("rounded-lg border bg-card p-4 text-card-foreground", parameters.narrow ? "max-w-xs" : "max-w-4xl")}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ContributionChart>;

export default meta;
type Story = StoryObj<typeof meta>;

// 1年分。週を列、曜日を行にし、段の凡例と、表示している期間を出す
export const Default: Story = { name: "1年" };

// 3か月分。週の始まりを月曜にする
export const MondayStart: Story = {
  name: "3か月、週の始まりを月曜にする",
  args: {
    description: "10月の後半から、更新が増えています。",
    start: new Date(2026, 8, 1),
    values: sampleValues(new Date(2026, 8, 1), 91),
    weekStartsOn: 1,
  },
};

// 記録していない日（null）。塗らずに枠だけを描き、凡例に「値なし」を足す
export const Missing: Story = {
  name: "記録していない日",
  args: {
    description: "10月の1週目は、記録を止めていたため値がありません。",
    start: new Date(2026, 8, 1),
    values: sampleValues(new Date(2026, 8, 1), 91).map((v, i) => (i >= 30 && i < 37 ? null : v)),
  },
};

// 狭い幅（スマートフォンの幅）。収まらない古い週は省き、表示している期間を書く。すべての日は値の表で読む
export const Narrow: Story = {
  name: "狭い幅",
  parameters: { narrow: true },
};

// 値が0件。図の代わりに文を出し、表への切り替えは出さない
export const Empty: Story = {
  name: "値が0件",
  args: {
    description: "ドキュメントを更新すると、日ごとの数をここに表示します。",
    values: [],
    emptyMessage: "まだ更新の記録がありません。",
  },
};

// 値の表に切り替えた状態
export const TableView: Story = {
  name: "値の表",
  args: MondayStart.args,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "表で見る" }));
  },
};

// マウスを乗せて、ツールチップを出した状態（スクリーンショットにも使う）
export const Hovered: Story = {
  name: "ツールチップを出した状態",
  play: async ({ canvasElement }) => {
    hoverChartAt(canvasElement, 0.7, 0.4);
  },
};

// integer を指定すると、段の幅を整数にする。会話の件数のように、値が整数だけを取るときに使う
export const Integer: Story = {
  name: "段を整数にする（integer）",
  args: {
    description: "月の後半にかけて、対応した件数が増えています。",
    start: new Date(2026, 10, 1),
    values: sampleValues(new Date(2026, 10, 1), 30).map(v => v % 3),
    valueLabel: "対応件数",
    integer: true,
  },
};

// tableRowLimit を指定すると、値の表に新しい週だけを残し、省いた数を書く
export const TableRowLimit: Story = {
  name: "表の行数の上限（tableRowLimit）",
  args: { ...MondayStart.args, tableRowLimit: 4 },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "表で見る" }));
  },
};
