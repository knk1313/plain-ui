import type { Meta, StoryObj } from "@storybook/react-vite";
import { Separator } from "./Separator.js";

const meta = {
  title: "まとめ方と切り替え/Separator",
  component: Separator,
} satisfies Meta<typeof Separator>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Horizontal: Story = {
  name: "横の線で区画を区切る（飾り）",
  render: args => (
    <div className="max-w-md space-y-4">
      <p>ドキュメントの内容を書く区画です。</p>
      <Separator {...args} />
      <p>コメントを書く区画です。</p>
    </div>
  ),
};

export const Vertical: Story = {
  name: "縦の線で横に並べた項目を区切る（飾り）",
  args: { orientation: "vertical" },
  render: args => (
    <div className="flex items-center gap-4 text-sm text-muted-foreground">
      <span>更新日 2026年11月30日</span>
      <Separator {...args} />
      <span>作成者 山田</span>
    </div>
  ),
};

export const Semantic: Story = {
  name: "区切りを読み上げにも伝える",
  args: { decorative: false },
  render: args => (
    <div className="max-w-md space-y-4">
      <p>共有中のドキュメントの一覧です。</p>
      <Separator {...args} />
      <p>自分だけのドキュメントの一覧です。</p>
    </div>
  ),
};
