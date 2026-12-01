import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Slider } from "./Slider.js";
import { Field } from "../field/Field.js";
import { Label } from "../label/Label.js";

const meta = {
  title: "操作と入力/Slider",
  component: Slider,
  args: { value: 40, onChange: () => {}, unit: "%", "aria-label": "音量" },
  decorators: [Story => <div className="w-80">{Story()}</div>],
} satisfies Meta<typeof Slider>;

export default meta;
type Story = StoryObj<typeof meta>;

// 値は使う側で持つ。ストーリーでは、動かした値を画面に返す
export const Default: Story = {
  name: "既定",
  render: function Render(args) {
    const [value, setValue] = useState(args.value);
    return <Slider {...args} value={value} onChange={setValue} />;
  },
};

export const Range: Story = {
  name: "始めと終わり",
  render: () => (
    <div className="space-y-4">
      <Slider value={0} onChange={() => {}} unit="%" aria-label="いちばん小さい値" />
      <Slider value={100} onChange={() => {}} unit="%" aria-label="いちばん大きい値" />
    </div>
  ),
};

// 英字の単位は数値との間に半角スペースを入れ、日本語の助数詞は続けて書く。桁は3桁ごとに区切る
export const Units: Story = {
  name: "単位と刻み",
  render: function Render() {
    const [size, setSize] = useState(16);
    const [count, setCount] = useState(20);
    const [budget, setBudget] = useState(15000);
    return (
      <div className="space-y-6">
        <Field id="font-size" label="文字の大きさ">
          <Slider value={size} onChange={setSize} min={12} max={24} unit="px" />
        </Field>
        <Field id="page-size" label="1ページに出す件数" description="10件ごとに選べます。">
          <Slider value={count} onChange={setCount} min={10} max={100} step={10} unit="件" />
        </Field>
        <Field id="budget" label="上限の金額">
          <Slider value={budget} onChange={setBudget} min={0} max={50000} step={1000} unit="円" />
        </Field>
      </div>
    );
  },
};

export const Disabled: Story = { name: "押せない", args: { disabled: true } };

// 名前は、溝の上に置いた <Label htmlFor> で付ける
export const WithLabel: Story = {
  name: "ラベルと組み合わせる",
  render: function Render() {
    const [value, setValue] = useState(60);
    return (
      <div className="space-y-2">
        <Label htmlFor="preview-zoom">プレビューの倍率</Label>
        <Slider id="preview-zoom" value={value} onChange={setValue} min={25} max={200} step={5} unit="%" />
      </div>
    );
  },
};

// キーボードでつまみに移ったときの、フォーカスの輪
export const Focused: Story = {
  name: "フォーカスした状態",
  render: Default.render,
  play: async ({ userEvent }) => {
    await userEvent.tab();
  },
};
