import type { Meta, StoryObj } from "@storybook/react-vite";
import { Chip } from "./Chip.js";

const meta = {
  title: "操作と入力/Chip",
  component: Chip,
  args: { children: "状態：共有中" },
} satisfies Meta<typeof Chip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "外すボタンなし" };

export const Removable: Story = {
  name: "外すボタンあり",
  args: { onRemove: () => {}, removeLabel: "「状態：共有中」の絞り込みを外す" },
};

export const LongText: Story = {
  name: "長い文字（幅に収まらないときは末尾を省く）",
  render: () => (
    <div className="w-64">
      <Chip onRemove={() => {}} removeLabel="「フォルダ：2026年度の営業部の提案書と見積もりの控え」の絞り込みを外す">
        フォルダ：2026年度の営業部の提案書と見積もりの控え
      </Chip>
    </div>
  ),
};

// 外せるチップを並べる「かけている絞り込み」は、TagGroup で置く（docs/components/tag-group.md の COMPONENTS-035）。ストーリーは TagGroup にある
