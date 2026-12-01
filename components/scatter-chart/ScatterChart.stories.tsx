import type { Meta, StoryObj } from "@storybook/react-vite";
import { cn } from "../../lib/cn.js";
import { ScatterChart, type ScatterPoint } from "./ScatterChart.js";

// 決まった並びの、ばらついた点を作る（ストーリーのスクリーンショットが撮るたびに変わらないように、乱数は使わない）
function spread(count: number, seed: number, make: (r: () => number, i: number) => ScatterPoint): ScatterPoint[] {
  let s = seed;
  const r = () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
  return Array.from({ length: count }, (_, i) => make(r, i));
}

const stores: ScatterPoint[] = [
  { label: "本店", x: 1200, y: 3400 },
  { label: "駅前店", x: 450, y: 1900 },
  { label: "北口店", x: 600, y: 1500 },
  { label: "南口店", x: 820, y: 2600 },
  { label: "東店", x: 980, y: 2300 },
  { label: "西店", x: 300, y: 800 },
  { label: "中央店", x: 1050, y: 3100 },
  { label: "港店", x: 700, y: 2100 },
  { label: "公園前店", x: 520, y: 1300 },
  { label: "大通り店", x: 880, y: 2900 },
];

const meta = {
  title: "グラフ/ScatterChart",
  component: ScatterChart,
  args: {
    label: "店舗ごとの売り場の広さと売上",
    description: "売り場が広い店ほど、売上が多い傾向があります。駅前店は、広さの割に売上が多くなっています。",
    series: [{ name: "店舗", points: stores }],
    xLabel: "売り場の広さ",
    xUnit: "m²",
    yLabel: "月の売上",
    yUnit: "万円",
    categoryLabel: "店舗",
  },
  // 置いた場所の幅に合わせて描くので、カードの幅で確かめる。parameters.narrow で、スマートフォンの幅（320px）にする
  decorators: [
    (Story, { parameters }) => (
      <div className={cn("rounded-lg border bg-card p-4 text-card-foreground", parameters.narrow ? "max-w-xs" : "max-w-2xl")}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ScatterChart>;

export default meta;
type Story = StoryObj<typeof meta>;

// 系列が1つ。白黒の丸で描き、凡例は出さない
export const Single: Story = { name: "系列が1つ" };

const plans = [
  { name: "フリー", seed: 3, users: 40, hours: 6, docs: 1.2 },
  { name: "チーム", seed: 7, users: 30, hours: 14, docs: 2 },
  { name: "企業", seed: 11, users: 20, hours: 24, docs: 2.6 },
];

// 系列が複数。色に加えて、印の形で描き分ける。点が重なるところは、中が透けて下の点の輪郭が見える
export const MultipleSeries: Story = {
  name: "系列が複数",
  args: {
    label: "プランごとの利用時間と作成したドキュメント",
    description: "どのプランでも、利用時間が長い人ほど、多くのドキュメントを作っています。企業プランの利用者は、利用時間が長い側に集まっています。",
    series: plans.map(plan => ({
      name: plan.name,
      points: spread(plan.users, plan.seed, (r, i) => {
        const hours = Math.round((plan.hours + (r() - 0.5) * 16) * 10) / 10;
        return { label: `${plan.name}の利用者${i + 1}`, x: Math.max(0.5, hours), y: Math.max(0, Math.round(hours * plan.docs + (r() - 0.5) * 12)) };
      }),
    })),
    xLabel: "週の利用時間",
    xUnit: "時間",
    yLabel: "作成したドキュメント",
    yUnit: "件",
    categoryLabel: "利用者",
  },
};

// 系列が5つ。使える描き分け（丸、四角、三角、ひし形、逆三角）をすべて見る
export const FiveSeries: Story = {
  name: "系列が5つ",
  args: {
    label: "部署ごとの人数と申請",
    description: "人数の多い部署ほど、申請が多くなっています。",
    series: ["営業部", "開発部", "総務部", "人事部", "経理部"].map((name, k) => ({
      name,
      points: spread(6, k + 21, (r, i) => {
        const people = Math.round(10 + r() * 50);
        return { label: `${name}${i + 1}課`, x: people, y: Math.round(people * (0.6 + k * 0.15) + r() * 10) };
      }),
    })),
    xLabel: "人数",
    xUnit: "人",
    yLabel: "申請の数",
    yUnit: "件",
    categoryLabel: "課",
  },
};

// 点が多く重なる。中を半透明に塗るので、重なるほど濃く見え、点の集まり方が分かる。まとめて密度で描くことはしない
export const Dense: Story = {
  name: "点が重なる",
  args: {
    label: "問い合わせごとの返信までの時間と満足度",
    description: "返信までの時間が2時間を超えると、満足度が下がる問い合わせが増えます。",
    series: [
      {
        name: "問い合わせ",
        points: spread(300, 5, (r, i) => {
          const wait = Math.round(r() * r() * 80) / 10;
          return { label: `問い合わせ${i + 1}`, x: wait, y: Math.min(100, Math.max(0, Math.round(92 - wait * 6 + (r() - 0.5) * 30))) };
        }),
      },
    ],
    xLabel: "返信までの時間",
    xUnit: "時間",
    yLabel: "満足度",
    yUnit: "点",
    categoryLabel: "問い合わせ",
  },
};

// 狭い幅（スマートフォンの幅）。横の値の軸の目盛りの値が重ならないように、目盛りを減らす
export const Narrow: Story = {
  name: "狭い幅",
  parameters: { narrow: true },
};

// 値が0件。図の代わりに文を出し、表への切り替えは出さない
export const Empty: Story = {
  name: "値が0件",
  args: {
    description: "絞り込みの条件を変えると、店舗ごとの売り場の広さと売上をここに表示します。",
    series: [{ name: "店舗", points: [] }],
    emptyMessage: "条件に一致する店舗がありません。",
  },
};

// 値の表に切り替えた状態。値のない点（null）は「値なし」と書く
export const TableView: Story = {
  name: "値の表",
  args: {
    series: [{ name: "店舗", points: [...stores.slice(0, 5), { label: "新店", x: 640, y: null }] }],
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "表で見る" }));
  },
};

// マウスを乗せて、ツールチップを出した状態（スクリーンショットにも使う）
export const Hovered: Story = {
  name: "ツールチップを出した状態",
  args: { ...MultipleSeries.args },
  play: async ({ canvasElement }) => {
    // 2つ目の系列の、最初の点の中央にマウスを動かす
    const marker = canvasElement.querySelectorAll("svg[width] > :is(circle, rect, path)")[plans[0].users];
    const target = canvasElement.querySelector<SVGRectElement>('svg rect[fill="transparent"]');
    if (!marker || !target) return;
    const box = marker.getBoundingClientRect();
    const clientX = box.left + box.width / 2;
    const clientY = box.top + box.height / 2;
    target.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientX, clientY, pointerType: "mouse" }));
  },
};
