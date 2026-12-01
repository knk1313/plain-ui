import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { PaperclipIcon } from "lucide-react";
import { Composer, type ComposerProps } from "./Composer.js";
import { Button } from "../button/Button.js";
import { Chip } from "../chip/Chip.js";

const meta = {
  title: "操作と入力/Composer",
  component: Composer,
  args: { "aria-label": "メッセージ", placeholder: "メッセージを入力", value: "", onChange: () => {}, onSubmit: () => {} },
  decorators: [Story => <div className="max-w-2xl"><Story /></div>],
} satisfies Meta<typeof Composer>;

export default meta;
type Story = StoryObj<typeof meta>;

// 文章を状態で持ち、送ったら空にして、送った文章を下に出す
function Chat(args: ComposerProps) {
  const [value, setValue] = useState(args.value);
  const [sent, setSent] = useState("");
  return (
    <div className="space-y-2">
      <Composer
        {...args}
        value={value}
        onChange={setValue}
        onSubmit={next => {
          setSent(next);
          setValue("");
        }}
      />
      <p className="text-sm text-muted-foreground">送った文章：{sent || "なし"}</p>
    </div>
  );
}

export const Default: Story = { name: "空", render: args => <Chat {...args} /> };
export const WithValue: Story = {
  name: "入力がある",
  args: { value: "先週の定例の議事録を、3行で要約してください。" },
  render: args => <Chat {...args} />,
};
export const Long: Story = {
  name: "長い文章",
  args: {
    value: Array.from({ length: 12 }, (_, i) => `${i + 1}行目：議事録の要点を、箇条書きで残します。`).join("\n"),
  },
  render: args => <Chat {...args} />,
};
export const Generating: Story = {
  name: "生成中",
  args: { value: "", generating: true, onStop: () => {} },
};
export const WithSlots: Story = {
  name: "上と横に置く",
  args: {
    value: "この資料の要点をまとめてください。",
    above: (
      <ul className="flex flex-wrap items-center gap-2" aria-label="添付したファイル">
        <li>
          <Chip onRemove={() => {}} removeLabel="「定例の議事録.pdf」を外す">定例の議事録.pdf</Chip>
        </li>
      </ul>
    ),
    beside: (
      <Button size="icon" variant="ghost" aria-label="ファイルを添付する">
        <PaperclipIcon aria-hidden="true" className="size-4 text-icon" />
      </Button>
    ),
  },
  render: args => <Chat {...args} />,
};
export const Disabled: Story = { name: "押せない", args: { disabled: true, value: "先週の議事録を要約してください。" } };
