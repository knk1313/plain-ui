import type { Meta, StoryObj } from "@storybook/react-vite";
import { NavGroup, NavLink } from "./NavGroup.js";

const meta = {
  title: "ナビゲーション/NavGroup",
  component: NavGroup,
  args: { label: "設定", defaultOpen: true, children: null },
  decorators: [Story => <nav aria-label="メニュー" className="w-60"><Story /></nav>],
} satisfies Meta<typeof NavGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Menu: Story = {
  name: "メニュー",
  render: args => (
    <div className="space-y-1">
      <NavLink href="#" current>ドキュメント</NavLink>
      <NavLink href="#">ゴミ箱</NavLink>
      <NavGroup {...args}>
        <NavLink href="#">ワークスペース</NavLink>
        <NavLink href="#">アカウント</NavLink>
      </NavGroup>
    </div>
  ),
};
