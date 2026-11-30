import type { Meta, StoryObj } from "@storybook/react-vite";
import { Pagination } from "./Pagination.js";

// 1ページ目は page をクエリから外す（docs/list.md の「一覧の状態とURL」）
const href = (page: number) => (page === 1 ? "?" : `?page=${page}`);

const meta = {
  title: "一覧の操作/Pagination",
  component: Pagination,
  args: { page: 5, pageCount: 20, href },
} satisfies Meta<typeof Pagination>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "ページが多いとき" };
export const First: Story = { name: "最初のページ", args: { page: 1 } };
export const Last: Story = { name: "最後のページ", args: { page: 20 } };
export const Few: Story = { name: "ページが少ないとき", args: { page: 2, pageCount: 4 } };
