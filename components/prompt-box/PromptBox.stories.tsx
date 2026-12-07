import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { PaperclipIcon } from "lucide-react";
import { PromptBox, type PromptBoxProps } from "./PromptBox.js";
import { Button } from "../button/Button.js";
import { Chip } from "../chip/Chip.js";
import { ModelEffort } from "../model-effort/ModelEffort.js";
import { sampleModels } from "../model-effort/sample.js";

const meta = {
  title: "ブロック/PromptBox",
  component: PromptBox,
  args: { "aria-label": "エージェントへの指示", placeholder: "エージェントに指示する", value: "", onChange: () => {}, onSubmit: () => {} },
  decorators: [Story => <div className="max-w-2xl"><Story /></div>],
} satisfies Meta<typeof PromptBox>;

export default meta;
type Story = StoryObj<typeof meta>;

// 指示を状態で持ち、送ったら空にする
function Session(args: PromptBoxProps) {
  const [value, setValue] = useState(args.value);
  return <PromptBox {...args} value={value} onChange={setValue} onSubmit={() => setValue("")} />;
}

// モデルと推論強度を状態で持つ（実際の画面では、呼び出し側のデータから渡す）
function ModelPicker() {
  const [model, setModel] = useState<string | undefined>("claude-opus");
  const [effort, setEffort] = useState<string | undefined>("high");
  return <ModelEffort models={sampleModels} model={model} onModelChange={setModel} effort={effort} onEffortChange={setEffort} />;
}

export const Default: Story = { name: "空", render: args => <Session {...args} /> };
export const WithValue: Story = {
  name: "入力がある",
  args: { value: "ログイン画面のテストが落ちている原因を調べて、直してください。" },
  render: args => <Session {...args} />,
};
export const Long: Story = {
  name: "長い指示",
  args: { value: Array.from({ length: 12 }, (_, i) => `${i + 1}．テストを足す対象のファイルと、期待する振る舞いを書く。`).join("\n") },
  render: args => <Session {...args} />,
};
export const Generating: Story = {
  name: "実行中",
  args: { value: "", generating: true, onStop: () => {} },
};
export const WithSlots: Story = {
  name: "添付と補助の操作",
  args: {
    value: "この仕様書のとおりに実装してください。",
    above: (
      <ul className="flex flex-wrap items-center gap-2" aria-label="添付したファイル">
        <li>
          <Chip onRemove={() => {}} removeLabel="「仕様書.md」を外す">仕様書.md</Chip>
        </li>
      </ul>
    ),
    actions: (
      <Button size="icon" variant="ghost" aria-label="ファイルを添付する">
        <PaperclipIcon aria-hidden="true" className="size-4 text-icon" />
      </Button>
    ),
  },
  render: args => <Session {...args} />,
};
export const Full: Story = {
  name: "資料を添え、モデルと作業の場所を出す",
  args: {
    value: "この資料を要約して",
    above: (
      <ul className="flex flex-wrap items-center gap-2" aria-label="添付したファイル">
        <li>
          <Chip onRemove={() => {}} removeLabel="「Q3 board update.pdf」を外す">Q3 board update.pdf</Chip>
        </li>
      </ul>
    ),
    actions: (
      <>
        <Button size="icon" variant="ghost" aria-label="ファイルを添付する">
          <PaperclipIcon aria-hidden="true" className="size-4 text-icon" />
        </Button>
        <ModelPicker />
      </>
    ),
    branch: "main",
    folder: "plain-ui",
  },
  render: args => <Session {...args} />,
};
export const WithNotice: Story = {
  name: "送れない理由を知らせる",
  args: {
    value: "この仕様書のとおりに実装してください。",
    notice: (
      <div aria-live="polite">
        <p className="mb-2 text-sm text-danger-text">添付のアップロードが終わってから送信してください。</p>
      </div>
    ),
  },
  render: args => <Session {...args} />,
};
export const Disabled: Story = { name: "押せない", args: { disabled: true, value: "ログイン画面のテストを直してください。" } };
export const SendDisabledWhenEmpty: Story = {
  name: "空のあいだは送信を押せない",
  args: { value: "", sendDisabledWhenEmpty: true, placeholder: "指示を入力してください" },
  render: args => <Session {...args} />,
};
