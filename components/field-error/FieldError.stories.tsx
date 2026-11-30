import type { Meta, StoryObj } from "@storybook/react-vite";
import { FieldError } from "./FieldError.js";

const meta = {
  title: "操作と入力/FieldError",
  component: FieldError,
  args: { id: "title-error", children: "255文字以内で入力してください。" },
} satisfies Meta<typeof FieldError>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
