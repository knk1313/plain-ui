import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Rewind, type Checkpoint, type RewindProps } from "./Rewind.js";

const checkpoints: Checkpoint[] = [
  { id: "c1", label: "プロジェクトを作った", time: "10:02", effect: "すべてのファイルが、作った直後の内容に戻ります。" },
  { id: "c2", label: "ログイン画面を作った", time: "10:20", effect: "ログイン画面の3ファイルの変更が取り消されます。" },
  { id: "c3", label: "テストを足した", time: "10:42", effect: "テストの2ファイルが取り消されます。" },
  { id: "c4", label: "返金のルールを直した", time: "11:05" },
];

const meta = {
  title: "ブロック/Rewind",
  component: Rewind,
  args: { checkpoints, currentId: "c4", onRewind: () => {} },
  decorators: [Story => <div className="max-w-xl"><Story /></div>],
} satisfies Meta<typeof Rewind>;

export default meta;
type Story = StoryObj<typeof meta>;

function Session(args: RewindProps) {
  const [currentId, setCurrentId] = useState(args.currentId);
  return <Rewind {...args} currentId={currentId} onRewind={async id => { await args.onRewind(id); setCurrentId(id); }} />;
}

export const Default: Story = { name: "履歴", render: args => <Session {...args} /> };
export const Middle: Story = { name: "途中に戻した後", args: { currentId: "c2" }, render: args => <Session {...args} /> };
export const Disabled: Story = { name: "戻せない", args: { disabled: true } };
export const Empty: Story = { name: "履歴がない", args: { checkpoints: [] } };
