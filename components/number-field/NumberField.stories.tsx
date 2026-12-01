import type { Meta, StoryObj } from "@storybook/react-vite";
import { Field } from "../field/Field.js";
import { NumberField } from "./NumberField.js";

const meta = {
  title: "操作と入力/NumberField",
  component: NumberField,
  args: { "aria-label": "部数", defaultValue: 3 },
  decorators: [Story => <div className="max-w-xs"><Story /></div>],
} satisfies Meta<typeof NumberField>;

export default meta;
type Story = StoryObj<typeof meta>;

// 部数の欄。1〜99部を選ぶ
const copies = { min: 1, max: 99 };

export const Default: Story = { args: copies };
export const WithUnit: Story = {
  name: "単位と桁区切り",
  args: { "aria-label": "予算", defaultValue: 128000, min: 0, step: 1000, unit: "円" },
};
export const Decimal: Story = {
  name: "小数の刻みと単位の記号",
  args: { "aria-label": "容量の上限", defaultValue: 12.5, min: 0, max: 100, step: 0.5, unit: "GB" },
};
export const Empty: Story = { name: "空", args: { ...copies, defaultValue: null } };
export const AtMin: Story = { name: "最小の値", args: { ...copies, defaultValue: 1 } };
export const WithField: Story = {
  name: "ラベルとエラー",
  render: () => (
    <Field id="copies" label="部数" required error="1〜99の数を入力してください。">
      <NumberField min={1} max={99} defaultValue={null} unit="部" />
    </Field>
  ),
};
export const Disabled: Story = { name: "押せない", args: { ...copies, disabled: true } };

// カウンター：減らすボタンを左、増やすボタンを右に置き、値を真ん中に寄せる
export const Counter: Story = {
  name: "カウンター（ボタンを両側に置く）",
  args: { "aria-label": "人数", defaultValue: 2, min: 1, max: 10, unit: "人", buttons: "sides" },
};
export const CounterAtMin: Story = {
  name: "カウンターの最小の値",
  args: { "aria-label": "個数", defaultValue: 1, min: 1, max: 10, buttons: "sides" },
};
