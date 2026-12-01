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

// 権限を得られる見込みのある項目は、隠さずに押せなくし、押せない理由と権限の得方を項目の下に書く（docs/navigation/menu-items.md の「メニュー項目」）
export const DisabledWithReason: Story = {
  name: "押せない項目と理由",
  render: args => (
    <div className="space-y-1">
      <NavLink href="#" current>ドキュメント</NavLink>
      <NavLink href="#">テンプレート</NavLink>
      <NavLink href="#" disabled description="管理者の権限が必要です。ワークスペースの管理者に依頼してください。">
        テンプレートの管理
      </NavLink>
      <NavLink href="#">ゴミ箱</NavLink>
      <NavGroup {...args}>
        <NavLink href="#">ワークスペース</NavLink>
        <NavLink href="#">アカウント</NavLink>
      </NavGroup>
    </div>
  ),
};
