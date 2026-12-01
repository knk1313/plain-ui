import type { Meta, StoryObj } from "@storybook/react-vite";
import { AlignCenterIcon, AlignLeftIcon, AlignRightIcon, ChevronLeftIcon, ChevronRightIcon, ZoomInIcon, ZoomOutIcon } from "lucide-react";
import { Button } from "../button/Button.js";
import { LinkButton } from "../link-button/LinkButton.js";
import { Menu, MenuItem, MenuSeparator } from "../menu/Menu.js";
import { Tooltip } from "../tooltip/Tooltip.js";
import { ButtonGroup } from "./ButtonGroup.js";

const meta = {
  title: "まとめ方と切り替え/ButtonGroup",
  component: ButtonGroup,
  args: { "aria-label": "ドキュメントの操作", children: null },
  argTypes: {
    orientation: { control: "inline-radio", options: ["horizontal", "vertical"] },
  },
} satisfies Meta<typeof ButtonGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  name: "横に並べる",
  render: args => (
    <ButtonGroup {...args}>
      <Button>共有する</Button>
      <Button>複製する</Button>
      <Button>書き出す</Button>
    </ButtonGroup>
  ),
};

export const WithMenu: Story = {
  name: "末尾に「その他」のメニュー",
  render: args => (
    <ButtonGroup {...args}>
      <Button>共有する</Button>
      <Button>複製する</Button>
      <Menu label="その他">
        <MenuItem>タイトルを変更する</MenuItem>
        <MenuItem>フォルダに移動する</MenuItem>
        <MenuSeparator />
        <MenuItem variant="danger">ゴミ箱に移動する</MenuItem>
      </Menu>
    </ButtonGroup>
  ),
};

export const IconOnly: Story = {
  name: "アイコンだけのボタン",
  args: { "aria-label": "表示の倍率" },
  render: args => (
    <ButtonGroup {...args}>
      <Button size="icon" aria-label="縮小する"><ZoomOutIcon aria-hidden="true" className="size-4" /></Button>
      <Button size="icon" aria-label="拡大する"><ZoomInIcon aria-hidden="true" className="size-4" /></Button>
    </ButtonGroup>
  ),
};

export const WithIcon: Story = {
  name: "アイコンと文字",
  args: { "aria-label": "文字の揃え" },
  render: args => (
    <ButtonGroup {...args}>
      <Button><AlignLeftIcon aria-hidden="true" className="size-4 text-icon" />左揃え</Button>
      <Button><AlignCenterIcon aria-hidden="true" className="size-4 text-icon" />中央揃え</Button>
      <Button><AlignRightIcon aria-hidden="true" className="size-4 text-icon" />右揃え</Button>
    </ButtonGroup>
  ),
};

// アイコンだけのボタンを Tooltip で包んで名前を見せ、ページを移動する操作を LinkButton で混ぜる。
// Tooltip がボタンの隣に置く span があっても、くっつけた角と境目の線はボタンとリンクだけで決まる
export const WithTooltipAndLink: Story = {
  name: "ツールチップとリンクを混ぜる",
  args: { "aria-label": "ページの移動" },
  render: args => (
    <ButtonGroup {...args}>
      <Tooltip content="前のドキュメント">
        <Button size="icon" aria-label="前のドキュメント"><ChevronLeftIcon aria-hidden="true" className="size-4" /></Button>
      </Tooltip>
      <LinkButton href="#">一覧に戻る</LinkButton>
      <Tooltip content="次のドキュメント">
        <Button size="icon" aria-label="次のドキュメント"><ChevronRightIcon aria-hidden="true" className="size-4" /></Button>
      </Tooltip>
    </ButtonGroup>
  ),
};

export const Vertical: Story = {
  name: "縦に並べる",
  args: { orientation: "vertical" },
  render: Default.render,
};

export const Small: Story = {
  name: "小さいボタン（横）",
  render: args => (
    <ButtonGroup {...args}>
      <Button size="sm">共有する</Button>
      <Button size="sm">複製する</Button>
      <Button size="sm">書き出す</Button>
    </ButtonGroup>
  ),
};

// 開いた状態を見る（スクリーンショットにも使う）。開くボタンを押して開く
export const Opened: Story = {
  name: "「その他」を開いた状態",
  render: WithMenu.render,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "その他" }));
  },
};
