import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Field } from "../field/Field.js";
import { Button } from "../button/Button.js";
import { OtpInput, type OtpInputProps } from "./OtpInput.js";

const meta = {
  title: "操作と入力/OtpInput",
  component: OtpInput,
  args: { value: "", onChange: () => {} },
  decorators: [Story => <div className="max-w-md"><Story /></div>],
} satisfies Meta<typeof OtpInput>;

export default meta;
type Story = StoryObj<typeof meta>;

const validate = (code: string, length: number) =>
  code.length === length ? undefined : `${length}桁の確認のコードを入力してください。`;

// 値を状態で持ち、Field でラベルと補足の説明を付ける。送信したときと離れたときに確かめ、エラーが出ている間だけ入力中にも確かめ直す（docs/form/validation-timing.md）
function VerifyForm({ initialError, ...args }: OtpInputProps & { initialError?: string }) {
  const length = args.length ?? 6;
  const [code, setCode] = useState(args.value);
  const [error, setError] = useState(initialError);
  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={event => {
        event.preventDefault();
        setError(validate(code, length));
      }}
    >
      <Field id="verify-code" label="確認のコード" error={error} description={`メールで届いた${length}桁の数字を入力してください。`}>
        <OtpInput
          {...args}
          value={code}
          onChange={next => {
            setCode(next);
            if (error) setError(validate(next, length));
          }}
          onBlur={() => setError(validate(code, length))}
        />
      </Field>
      <Button type="submit" variant="primary">確かめる</Button>
    </form>
  );
}

export const Default: Story = { name: "空", render: args => <VerifyForm {...args} /> };
export const Filled: Story = { name: "全桁が入った", args: { value: "482913" }, render: args => <VerifyForm {...args} /> };
export const Focused: Story = {
  name: "入力中",
  args: { value: "482" },
  render: args => <VerifyForm {...args} />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("textbox", { name: "確認のコード" }));
  },
};
export const WithError: Story = {
  name: "エラー",
  args: { value: "4829" },
  render: args => <VerifyForm {...args} initialError="6桁の確認のコードを入力してください。" />,
};
export const FourDigits: Story = { name: "4桁", args: { length: 4, value: "" }, render: args => <VerifyForm {...args} /> };
export const Disabled: Story = { name: "押せない", args: { value: "482913", disabled: true }, render: args => <VerifyForm {...args} /> };
