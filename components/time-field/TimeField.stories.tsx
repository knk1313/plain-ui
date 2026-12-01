import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { TimeField } from "./TimeField.js";
import { Field } from "../field/Field.js";

const meta = {
  title: "操作と入力/TimeField",
  component: TimeField,
  args: { "aria-label": "開始の時刻", defaultValue: "14:05" },
  decorators: [Story => <div className="max-w-xs"><Story /></div>],
} satisfies Meta<typeof TimeField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Empty: Story = { name: "空", args: { defaultValue: "" } };
export const WithSeconds: Story = { name: "秒まで入力する", args: { step: 1, defaultValue: "14:05:30" } };
export const Invalid: Story = { name: "エラー", args: { "aria-invalid": true } };
export const Disabled: Story = { name: "押せない", args: { disabled: true } };

// 選べる範囲と刻みを補足の説明に書き、範囲の外や刻みに合わない時刻は、離れたときにエラーで知らせる（docs/components/time-field.md）
function MeetingTime() {
  const [time, setTime] = useState("19:10");
  const [error, setError] = useState<string>();
  const validate = (input: HTMLInputElement) => {
    const { validity } = input;
    if (validity.valueMissing || validity.badInput) return "開始の時刻を入力してください。";
    if (validity.rangeUnderflow || validity.rangeOverflow) return "9:00から18:00の間で入力してください。";
    if (validity.stepMismatch) return "15分単位で入力してください（例：14:15）。";
    return undefined;
  };
  return (
    <Field id="meeting-time" label="開始の時刻" required error={error} description="9:00から18:00の間で、15分単位で入力してください。">
      <TimeField
        min="09:00"
        max="18:00"
        step={900}
        value={time}
        onChange={e => {
          setTime(e.target.value);
          // エラーが出ている間だけ、入力中にも確かめ直す（docs/form/clearing-errors.md）
          if (error) setError(validate(e.target));
        }}
        onBlur={e => setError(validate(e.target))}
      />
    </Field>
  );
}

export const WithField: Story = { name: "Fieldと範囲と刻み", render: () => <MeetingTime /> };
export const WithFieldError: Story = {
  name: "Fieldと範囲の外のエラー",
  render: () => (
    <Field id="meeting-time-error" label="開始の時刻" required error="9:00から18:00の間で入力してください。" description="9:00から18:00の間で、15分単位で入力してください。">
      <TimeField min="09:00" max="18:00" step={900} defaultValue="19:10" />
    </Field>
  ),
};
