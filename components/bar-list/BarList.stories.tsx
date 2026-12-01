import type { Meta, StoryObj } from "@storybook/react-vite";
import { cn } from "../../lib/cn.js";
import { BarList } from "./BarList.js";

const meta = {
  title: "グラフ/BarList",
  component: BarList,
  args: {
    label: "よく見られたドキュメント",
    description: "利用規約の改定のお知らせが、2位の倍以上見られています。",
    items: [
      { name: "利用規約の改定のお知らせ", value: 1204 },
      { name: "経費の精算の手順", value: 532 },
      { name: "新しいメンバーの受け入れの手引き", value: 418 },
      { name: "会議室の予約の決まり", value: 236 },
      { name: "その他", value: 98 },
    ],
    unit: "回",
    valueLabel: "見られた回数",
    categoryLabel: "ドキュメント",
  },
  // 置いた場所の幅に合わせて描くので、カードの幅で確かめる。parameters.narrow で、スマートフォンの幅（320px）にする
  decorators: [
    (Story, { parameters }) => (
      <div className={cn("rounded-lg border bg-card p-4 text-card-foreground", parameters.narrow ? "max-w-xs" : "max-w-2xl")}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof BarList>;

export default meta;
type Story = StoryObj<typeof meta>;

// 多い順に並べた、ふつうの形。いちばん多い項目の棒を幅いっぱいにする
export const Default: Story = { name: "基本" };

// 項目の名前が長い。切り詰めずに折り返し、値は右にそろえたまま出す
export const LongLabels: Story = {
  name: "長いラベル",
  args: {
    label: "フォルダごとのドキュメント",
    description: "契約書のフォルダに、ドキュメントの半分が集まっています。",
    items: [
      { name: "2026年度の契約書と覚書（取引先との基本契約、個別契約、秘密保持契約を含む）", value: 412 },
      { name: "社内規程と運用マニュアル", value: 168 },
      { name: "会議の議事録", value: 120 },
      { name: "プロジェクトの提案書と見積書", value: 96 },
      { name: "その他", value: 24 },
    ],
    unit: "件",
    valueLabel: "ドキュメントの数",
    categoryLabel: "フォルダ",
  },
};

// 狭い幅（スマートフォンの幅）
export const Narrow: Story = {
  name: "狭い幅",
  args: LongLabels.args,
  parameters: { narrow: true },
};

// 値のない項目と0の項目。棒は描かず、値の文字で「値なし」と「0」を書き分ける
export const MissingValues: Story = {
  name: "値なしと0",
  args: {
    label: "チームごとの使っている容量",
    description: "デザインのチームが、容量の大半を使っています。",
    items: [
      { name: "デザイン", value: 12.8 },
      { name: "開発", value: 3.4 },
      { name: "営業", value: 0 },
      { name: "人事（集計中）", value: null },
    ],
    unit: "GB",
    valueLabel: "使っている容量",
    categoryLabel: "チーム",
  },
};

// 値が0件。リストの代わりに文を出し、表への切り替えは出さない
export const Empty: Story = {
  name: "値が0件",
  args: {
    description: "ドキュメントが見られると、多い順にここに表示します。",
    items: [],
    emptyMessage: "まだ見られたドキュメントがありません。",
  },
};

// 値の表に切り替えた状態
export const TableView: Story = {
  name: "値の表",
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "表で見る" }));
  },
};
