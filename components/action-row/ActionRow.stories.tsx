import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "../button/Button.js";
import { ActionRow } from "./ActionRow.js";

const meta = {
  title: "まとめ方と切り替え/ActionRow",
  component: ActionRow,
  args: { children: null, actions: null },
} satisfies Meta<typeof ActionRow>;

export default meta;
type Story = StoryObj<typeof meta>;

const heading = "text-xl font-bold";

export const Default: Story = {
  name: "短い見出し（横に並ぶ）",
  render: args => (
    <ActionRow {...args} actions={<Button>共有する</Button>}>
      <h2 className={heading}>議事録</h2>
    </ActionRow>
  ),
};

// 同じ部品のまま、390pxでは操作が見出しの下に移る
export const LongTitle: Story = {
  name: "長い見出し（狭い幅で、操作が下に移る）",
  parameters: { screenshot: { widths: [1280, 390] } },
  render: args => (
    <ActionRow {...args} actions={<Button>共有する</Button>}>
      <h2 className={heading}>2026年度の全社の予算とプロジェクトの計画の見直しについて</h2>
    </ActionRow>
  ),
};

export const TwoActions: Story = {
  name: "操作が2つ",
  parameters: { screenshot: { widths: [1280, 390] } },
  render: args => (
    <ActionRow {...args} actions={<><Button>複製する</Button><Button>共有する</Button></>}>
      <h2 className={heading}>週次の定例の議事録</h2>
    </ActionRow>
  ),
};

// 行ごとに、名前の長さで並びが決まる
export const InList: Story = {
  name: "一覧の行（長さの違う名前）",
  parameters: { screenshot: { widths: [1280, 390] } },
  render: () => (
    <ul className="divide-y">
      {["議事録", "2026年度の全社の予算とプロジェクトの計画の見直し", "週次の定例"].map(name => (
        <li key={name} className="py-4">
          <ActionRow actions={<Button aria-label={`「${name}」の名前を変更する`}>名前を変更する</Button>}>{name}</ActionRow>
        </li>
      ))}
    </ul>
  ),
};
