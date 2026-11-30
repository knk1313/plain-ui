import type { Meta, StoryObj } from "@storybook/react-vite";
import { Spinner } from "./Spinner.js";

const meta = {
  title: "通知と状態/Spinner",
  component: Spinner,
} satisfies Meta<typeof Spinner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <p className="flex items-center gap-2 text-sm">
      <Spinner />
      <span className="text-trim">読み込み中</span>
    </p>
  ),
};
