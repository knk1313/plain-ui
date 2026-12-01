import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Radio, RadioGroup } from "./Radio.js";

const meta = {
  title: "操作と入力/Radio",
  component: RadioGroup,
  args: { legend: "共有の範囲", name: "visibility", defaultValue: "private", children: null },
  render: args => (
    <RadioGroup {...args}>
      <Radio value="private">自分だけ</Radio>
      <Radio value="team">チームのメンバー</Radio>
      <Radio value="public">リンクを知っている全員</Radio>
    </RadioGroup>
  ),
} satisfies Meta<typeof RadioGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

// 実際の画面では、選択を使う側の状態に持つ
export const Controlled: Story = {
  name: "選択を使う側で持つ",
  render: function Render(args) {
    const [value, setValue] = useState("team");
    return (
      <RadioGroup {...args} defaultValue={undefined} value={value} onChange={setValue}>
        <Radio value="private">自分だけ</Radio>
        <Radio value="team">チームのメンバー</Radio>
        <Radio value="public">リンクを知っている全員</Radio>
      </RadioGroup>
    );
  },
};

export const Required: Story = { name: "必須", args: { required: true, defaultValue: undefined } };

export const Invalid: Story = {
  name: "エラー",
  args: { required: true, defaultValue: undefined, error: "共有の範囲を選択してください。" },
};

export const Disabled: Story = { name: "押せない", args: { disabled: true } };

export const DisabledOption: Story = {
  name: "一部の選択肢が押せない",
  render: args => (
    <RadioGroup {...args}>
      <Radio value="private">自分だけ</Radio>
      <Radio value="team">チームのメンバー</Radio>
      <Radio value="public" disabled>
        リンクを知っている全員
      </Radio>
    </RadioGroup>
  ),
};

// 選択肢の文が折り返しても、丸は文の1行目に揃える（docs/layout/alignment.md の並びの揃え）
export const LongOption: Story = {
  name: "折り返す選択肢",
  render: args => (
    <div className="w-64">
      <RadioGroup {...args}>
        <Radio value="private">自分だけ</Radio>
        <Radio value="team">チームのメンバーと、チームに招待されている外部の協力者</Radio>
        <Radio value="public">リンクを知っている全員（ログインしていない人も含む）</Radio>
      </RadioGroup>
    </div>
  ),
};
