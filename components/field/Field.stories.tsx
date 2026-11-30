import type { Meta, StoryObj } from "@storybook/react-vite";
import { Field } from "./Field.js";
import { Input } from "../input/Input.js";

const meta = {
  title: "操作と入力/Field",
  component: Field,
  args: { id: "title", label: "タイトル", children: <Input defaultValue="週次の定例の議事録" /> },
  decorators: [Story => <div className="max-w-md"><Story /></div>],
} satisfies Meta<typeof Field>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Required: Story = { name: "必須", args: { required: true } };
export const WithError: Story = { name: "エラー", args: { required: true, error: "タイトルを入力してください。", children: <Input defaultValue="" /> } };
export const WithDescription: Story = { name: "補足の説明", args: { description: "255文字以内で入力してください。" } };
export const WithErrorAndDescription: Story = {
  name: "エラーと補足の説明",
  args: { required: true, error: "タイトルを入力してください。", description: "255文字以内で入力してください。", children: <Input defaultValue="" /> },
};

export const Form: Story = {
  name: "フォーム",
  render: () => (
    <form className="space-y-4">
      <Field id="form-title" label="タイトル" required description="255文字以内で入力してください。"><Input /></Field>
      <Field id="form-email" label="共有する相手のメールアドレス" error="メールアドレスの形で入力してください（例：name@example.com）。">
        <Input type="email" defaultValue="name@" />
      </Field>
    </form>
  ),
};
