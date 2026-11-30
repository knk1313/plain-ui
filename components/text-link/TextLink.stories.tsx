import type { Meta, StoryObj } from "@storybook/react-vite";
import { TextLink } from "./TextLink.js";

const meta = {
  title: "操作と入力/TextLink",
  component: TextLink,
  args: { href: "#", children: "共有の設定について" },
} satisfies Meta<typeof TextLink>;

export default meta;
type Story = StoryObj<typeof meta>;

export const InText: Story = {
  name: "本文の中",
  render: args => (
    <p className="max-w-prose text-sm text-foreground">
      リンクを知っている人も、ドキュメントを閲覧できます。<TextLink {...args} />を確かめてください。
    </p>
  ),
};

export const External: Story = {
  name: "外部のサイト",
  render: () => (
    <p className="max-w-prose text-sm text-foreground">
      アイコンは<TextLink href="https://lucide.dev/" external>Lucideのアイコンの一覧</TextLink>から選ぶ。
    </p>
  ),
};

// ルーターのリンクの代わりに、<a> を渡す。使う側では Next.js の Link などを渡す
export const AsChild: Story = {
  name: "ルーターのリンクに付ける",
  render: () => (
    <p className="max-w-prose text-sm text-foreground">
      消したドキュメントは<TextLink asChild><a href="#">ゴミ箱</a></TextLink>から戻せます。
    </p>
  ),
};
