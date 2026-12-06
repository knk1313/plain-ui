import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { ModelEffort, type ModelEffortProps } from "./ModelEffort.js";
import { sampleModels } from "./sample.js";

const meta = {
  title: "ブロック/ModelEffort",
  component: ModelEffort,
  args: { models: sampleModels, onModelChange: () => {}, onEffortChange: () => {} },
} satisfies Meta<typeof ModelEffort>;

export default meta;
type Story = StoryObj<typeof meta>;

// 選択を状態で持つ
function Picker(args: ModelEffortProps) {
  const [model, setModel] = useState(args.model);
  const [effort, setEffort] = useState(args.effort);
  return <ModelEffort {...args} model={model} onModelChange={setModel} effort={effort} onEffortChange={setEffort} />;
}

export const Default: Story = { name: "選んでいる", args: { model: "claude-opus", effort: "high" }, render: args => <Picker {...args} /> };
export const NoEffort: Story = { name: "推論強度を選べないモデル", args: { model: "qwen-coder" }, render: args => <Picker {...args} /> };
export const Unset: Story = { name: "未設定", render: args => <Picker {...args} /> };
export const SomeDisabled: Story = {
  name: "選べないモデルがある",
  args: {
    model: "claude-sonnet",
    effort: "medium",
    models: sampleModels.map(item => (item.value === "codex-max" ? { ...item, disabled: true, description: "利用上限に達しました" } : item)),
  },
  render: args => <Picker {...args} />,
};
export const Loading: Story = { name: "読み込み中", args: { loading: true } };
export const Empty: Story = { name: "モデルがない", args: { models: [] } };
export const Disabled: Story = { name: "押せない", args: { model: "claude-opus", effort: "high", disabled: true } };
