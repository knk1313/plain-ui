import type { Meta, StoryObj } from "@storybook/react-vite";
import { EllipsisIcon } from "lucide-react";
import { Menu, MenuItem, MenuSeparator } from "./Menu.js";

const meta = {
  title: "まとめ方と切り替え/Menu",
  component: Menu,
  args: { label: "ドキュメントの操作", children: null },
} satisfies Meta<typeof Menu>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  name: "文字のボタンで開く",
  render: args => (
    <Menu {...args}>
      <MenuItem>タイトルを変更する</MenuItem>
      <MenuItem>複製する</MenuItem>
      <MenuItem>フォルダに移動する</MenuItem>
    </Menu>
  ),
};

// 長い名前の項目。メニューが画面の幅を超えて外に出ず、項目の文字が折り返す（幅の狭い画面で確かめる）
export const LongLabel: Story = {
  name: "長い名前の項目",
  render: args => (
    <Menu {...args}>
      <MenuItem>hf.co/ggml-org/Qwen4-35B-A3B-GGUF:Q4_K_M に切り替えて、これまでの会話を引き継ぐ</MenuItem>
      <MenuItem>複製する</MenuItem>
    </Menu>
  ),
};

export const WithDanger: Story = {
  name: "破壊的な項目を末尾に置く",
  render: args => (
    <Menu {...args}>
      <MenuItem>タイトルを変更する</MenuItem>
      <MenuItem>複製する</MenuItem>
      <MenuSeparator />
      <MenuItem variant="danger">ゴミ箱に移動する</MenuItem>
    </Menu>
  ),
};

export const IconOnly: Story = {
  name: "アイコンだけのボタンで開く（行の操作）",
  render: args => (
    <Menu {...args} label="その他の操作" icon={<EllipsisIcon aria-hidden="true" className="size-4" />}>
      <MenuItem>複製する</MenuItem>
      <MenuItem>フォルダに移動する</MenuItem>
      <MenuSeparator />
      <MenuItem variant="danger">ゴミ箱に移動する</MenuItem>
    </Menu>
  ),
};

// 開いた状態を見る（スクリーンショットにも使う）。開くボタンを押して開く
export const Opened: Story = {
  name: "開いた状態",
  render: WithDanger.render,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "ドキュメントの操作" }));
  },
};

// 権限を得られる見込みのある項目は、隠さずに押せなくし、押せない理由と権限の得方を項目の下に書く（docs/interaction/permissions.md の権限）
export const DisabledWithReason: Story = {
  name: "押せない項目と理由（開いた状態）",
  render: args => (
    <Menu {...args}>
      <MenuItem>複製する</MenuItem>
      <MenuItem disabled description="編集者だけが移動できます。管理者に編集の権限を依頼してください。">
        フォルダに移動する
      </MenuItem>
      <MenuSeparator />
      <MenuItem variant="danger" disabled description="作成者だけがゴミ箱に移動できます。">
        ゴミ箱に移動する
      </MenuItem>
    </Menu>
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "ドキュメントの操作" }));
  },
};
