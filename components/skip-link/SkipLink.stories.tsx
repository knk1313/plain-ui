import type { Meta, StoryObj } from "@storybook/react-vite";
import { SkipLink } from "./SkipLink.js";

const meta = {
  title: "操作と入力/SkipLink",
  component: SkipLink,
  args: { href: "#main" },
} satisfies Meta<typeof SkipLink>;

export default meta;
type Story = StoryObj<typeof meta>;

// ふだんは見えない。プレビューを押してからTabキーを押すと、左上に出る
export const Default: Story = {
  name: "Tabキーで出る",
  render: args => (
    <>
      <SkipLink {...args} />
      <main id="main" tabIndex={-1} className="p-4 outline-none">
        <p className="text-sm">Tabキーを押すと、左上に「本文へ移動」のリンクが出ます。</p>
      </main>
    </>
  ),
};
