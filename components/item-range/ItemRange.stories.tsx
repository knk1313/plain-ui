import type { Meta, StoryObj } from "@storybook/react-vite";
import { ItemRange } from "./ItemRange.js";

const meta = {
  title: "一覧の操作/ItemRange",
  component: ItemRange,
  args: { total: 1234, page: 2, pageSize: 50 },
} satisfies Meta<typeof ItemRange>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "件数と範囲" };
export const OnePage: Story = { name: "1ページに収まるとき", args: { total: 12, page: 1 } };
