import type { Meta, StoryObj } from "@storybook/react-vite";
import { Skeleton } from "./Skeleton.js";

const meta = {
  title: "通知と状態/Skeleton",
  component: Skeleton,
} satisfies Meta<typeof Skeleton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const List: Story = {
  name: "一覧の読み込み中",
  render: () => (
    <ul aria-busy="true" className="space-y-2">
      <li><Skeleton className="h-4 w-48" /></li>
      <li><Skeleton className="h-4 w-64" /></li>
      <li><Skeleton className="h-4 w-40" /></li>
    </ul>
  ),
};
