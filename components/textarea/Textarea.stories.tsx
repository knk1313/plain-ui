import type { Meta, StoryObj } from "@storybook/react-vite";
import { Textarea } from "./Textarea.js";
import { Field } from "../field/Field.js";

const meta = {
  title: "操作と入力/Textarea",
  component: Textarea,
  args: { "aria-label": "コメント", defaultValue: "来週の定例までに、議題の案を共有してください。" },
  decorators: [Story => <div className="max-w-md"><Story /></div>],
} satisfies Meta<typeof Textarea>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Empty: Story = { name: "空", args: { defaultValue: "" } };
export const Long: Story = {
  name: "長い文章",
  args: {
    defaultValue: Array.from({ length: 14 }, (_, i) => `${i + 1}行目：議事録の要点を、箇条書きで残します。`).join("\n"),
  },
};
export const Invalid: Story = { name: "エラー", args: { "aria-invalid": true, defaultValue: "" } };
export const Disabled: Story = { name: "押せない", args: { disabled: true } };

export const WithField: Story = {
  name: "Field と組み合わせる",
  render: () => (
    <form className="space-y-4">
      <Field id="story-comment" label="コメント" required>
        <Textarea />
      </Field>
      <Field id="story-note" label="変更のメモ" error="1000文字以内で入力してください。">
        <Textarea defaultValue="変更の理由を書きます。" />
      </Field>
    </form>
  ),
};
