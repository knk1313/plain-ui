import type { Meta, StoryObj } from "@storybook/react-vite";
import { Label } from "./Label.js";

const meta = {
  title: "操作と入力/Label",
  component: Label,
  args: { children: "タイトル", htmlFor: "title" },
} satisfies Meta<typeof Label>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Required: Story = { name: "必須", args: { required: true } };
