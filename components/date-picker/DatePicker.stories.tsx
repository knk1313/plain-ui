import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Field } from "../field/Field.js";
import { DatePicker } from "./DatePicker.js";

const meta = {
  title: "操作と入力/DatePicker",
  component: DatePicker,
  args: { value: null, onChange: () => {} },
  decorators: [Story => <div className="max-w-md"><Story /></div>],
  // 選択と、打ち込んだ文字のエラーを状態で持ち、Field のエラーは離れたときに出す（docs/form/validation-timing.md）
  render: function Render(args) {
    const [value, setValue] = useState(args.value);
    const [typedError, setTypedError] = useState<string | undefined>();
    // 打ち込んだ文字のエラーを先に見て、なければ必須かどうかを見る
    const validate = (date: Date | null, nextError?: string) => nextError ?? (args.required && !date ? "公開日を入力してください。" : undefined);
    const [error, setError] = useState<string | undefined>(args["aria-invalid"] ? validate(value) : undefined);
    return (
      <Field id="publish-date" label="公開日" required={args.required} error={error} description="2026/12/1 のように、年、月、日の順に入力します。">
        <DatePicker
          {...args}
          value={value}
          onChange={(date, nextError) => {
            setValue(date);
            setTypedError(nextError);
            if (error) setError(validate(date, nextError));
          }}
          onBlur={() => setError(validate(value, typedError))}
        />
      </Field>
    );
  },
} satisfies Meta<typeof DatePicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "まだ選んでいない" };

export const Selected: Story = { name: "日を選んだ状態", args: { value: new Date(2026, 10, 24) } };

export const Invalid: Story = { name: "エラー", args: { required: true, "aria-invalid": true } };

export const Disabled: Story = { name: "押せない", args: { value: new Date(2026, 10, 24), disabled: true } };

// 選べる範囲は、補足の説明でも伝える
export const Range: Story = {
  name: "選べる範囲がある",
  args: { value: new Date(2026, 11, 4), min: new Date(2026, 11, 1), max: new Date(2026, 11, 20) },
  render: function Render(args) {
    const [value, setValue] = useState(args.value);
    return (
      <Field id="publish-date" label="公開日" description="2026年12月1日から2026年12月20日まで選べます。">
        <DatePicker {...args} value={value} onChange={setValue} />
      </Field>
    );
  },
};

// 開いた状態を見る（スクリーンショットにも使う）。カレンダーを開くボタンを押して開く
export const Opened: Story = {
  name: "開いた状態",
  args: { value: new Date(2026, 10, 24) },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "カレンダーから選ぶ" }));
  },
};
