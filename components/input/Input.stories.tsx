import type { Meta, StoryObj } from "@storybook/react-vite";
import { Input } from "./Input.js";

const meta = {
  title: "操作と入力/Input",
  component: Input,
  args: { "aria-label": "タイトル", defaultValue: "週次の定例の議事録" },
} satisfies Meta<typeof Input>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Invalid: Story = { name: "エラー", args: { "aria-invalid": true, defaultValue: "" } };
export const Disabled: Story = { name: "押せない", args: { disabled: true } };
