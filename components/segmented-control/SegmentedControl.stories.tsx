import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { ListIcon, TableIcon } from "lucide-react";
import { Segment, SegmentedControl } from "./SegmentedControl.js";

const meta = {
  title: "まとめ方と切り替え/SegmentedControl",
  component: SegmentedControl,
  args: { value: "table", onChange: () => {}, "aria-label": "表示の形式", children: null },
  // 実際の画面では、選択を使う側の状態（URLのクエリなど）に持つ
  render: function Render(args) {
    const [view, setView] = useState(args.value);
    return (
      <SegmentedControl {...args} value={view} onChange={setView}>
        <Segment value="table">表</Segment>
        <Segment value="list">一覧</Segment>
      </SegmentedControl>
    );
  },
} satisfies Meta<typeof SegmentedControl>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "表と一覧" };

export const WithIcon: Story = {
  name: "アイコンと文言",
  render: function Render(args) {
    const [view, setView] = useState(args.value);
    return (
      <SegmentedControl {...args} value={view} onChange={setView}>
        <Segment value="table" icon={<TableIcon aria-hidden="true" className="size-4" />}>
          表
        </Segment>
        <Segment value="list" icon={<ListIcon aria-hidden="true" className="size-4" />}>
          一覧
        </Segment>
      </SegmentedControl>
    );
  },
};

// アイコンだけの選択肢には、aria-label で名前を付ける。名前は、マウスを乗せたときとフォーカスしたときに、ツールチップでも見せる
export const IconOnly: Story = {
  name: "アイコンだけ",
  render: function Render(args) {
    const [view, setView] = useState(args.value);
    return (
      <SegmentedControl {...args} value={view} onChange={setView}>
        <Segment value="table" aria-label="表" icon={<TableIcon aria-hidden="true" className="size-4" />} />
        <Segment value="list" aria-label="一覧" icon={<ListIcon aria-hidden="true" className="size-4" />} />
      </SegmentedControl>
    );
  },
};

// アイコンだけの選択肢の名前を、ツールチップで見せた状態（スクリーンショットにも使う）。Tabキーでフォーカスして出す
export const IconOnlyTooltip: Story = {
  name: "アイコンだけ（名前のツールチップ）",
  render: IconOnly.render,
  play: async ({ userEvent }) => {
    await userEvent.tab();
  },
};

export const Five: Story = {
  name: "5個の選択肢",
  args: { value: "week", "aria-label": "期間" },
  render: function Render(args) {
    const [range, setRange] = useState(args.value);
    return (
      <SegmentedControl {...args} value={range} onChange={setRange}>
        <Segment value="day">日</Segment>
        <Segment value="week">週</Segment>
        <Segment value="month">月</Segment>
        <Segment value="quarter">四半期</Segment>
        <Segment value="year">年</Segment>
      </SegmentedControl>
    );
  },
};

export const Disabled: Story = { name: "押せない", args: { disabled: true } };

export const DisabledOption: Story = {
  name: "一部の選択肢が押せない",
  render: function Render(args) {
    const [view, setView] = useState(args.value);
    return (
      <SegmentedControl {...args} value={view} onChange={setView}>
        <Segment value="table">表</Segment>
        <Segment value="list">一覧</Segment>
        <Segment value="board" disabled>
          ボード
        </Segment>
      </SegmentedControl>
    );
  },
};
