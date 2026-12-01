import type { Meta, StoryObj } from "@storybook/react-vite";
import { Pagination } from "./Pagination.js";

// 1ページ目は page をクエリから外す（docs/list/paging.md の「一覧の状態とURL」）
const href = (page: number) => (page === 1 ? "?" : `?page=${page}`);

const meta = {
  title: "一覧の操作/Pagination",
  component: Pagination,
  args: { page: 5, pageCount: 20, href },
  // 狭い形への切り替えは、外側の @container の幅で決まる。使う側の本文の領域（main）と同じく、入れ物に @container を付ける
  decorators: [Story => <div className="@container"><Story /></div>],
} satisfies Meta<typeof Pagination>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "ページが多いとき" };
export const First: Story = { name: "最初のページ", args: { page: 1 } };
export const Last: Story = { name: "最後のページ", args: { page: 20 } };
export const Few: Story = { name: "ページが少ないとき", args: { page: 2, pageCount: 4 } };
// 画面が広くても、置き場所が768px未満なら「前へ」「5 / 20」「次へ」だけにする（サイドバーの横、ダイアログの中など）
export const NarrowContainer: Story = {
  name: "狭い入れ物に置いたとき",
  decorators: [Story => <div className="@container max-w-sm"><Story /></div>],
};
