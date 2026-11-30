import type { Meta, StoryObj } from "@storybook/react-vite";
import { PlusIcon, Trash2Icon } from "lucide-react";
import { LinkButton } from "./LinkButton.js";

const meta = {
  title: "操作と入力/LinkButton",
  component: LinkButton,
  args: { href: "#", children: "ゴミ箱" },
  argTypes: {
    variant: { control: "inline-radio", options: ["primary", "secondary", "ghost", "muted", "danger"] },
    size: { control: "inline-radio", options: ["sm", "md", "lg", "icon"] },
  },
} satisfies Meta<typeof LinkButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: { variant: "primary", children: <><PlusIcon aria-hidden="true" className="size-4" />ドキュメントを作成する</> },
};
export const Secondary: Story = {};
export const Ghost: Story = { args: { variant: "ghost" } };

export const IconOnly: Story = {
  name: "アイコンだけ",
  args: { variant: "ghost", size: "icon", "aria-label": "ゴミ箱", children: <Trash2Icon aria-hidden="true" className="size-4" /> },
};

// ルーターのリンクの代わりに、<a> を渡す。使う側では Next.js の Link などを渡す
export const AsChild: Story = {
  name: "ルーターのリンクに付ける",
  render: () => (
    <LinkButton asChild variant="primary">
      <a href="#">ドキュメントを作成する</a>
    </LinkButton>
  ),
};

export const Sizes: Story = {
  name: "大きさ",
  render: args => (
    <div className="flex flex-wrap items-center gap-2">
      <LinkButton href="#" variant={args.variant} size="sm">小さい</LinkButton>
      <LinkButton href="#" variant={args.variant} size="md">ふつう</LinkButton>
      <LinkButton href="#" variant={args.variant} size="lg">大きい</LinkButton>
    </div>
  ),
};
