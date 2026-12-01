import type { Meta, StoryObj } from "@storybook/react-vite";
import { useRef, useState } from "react";
import { ComposerPanel, type ComposerPanelOption } from "./ComposerPanel.js";
import { Popover } from "../popover/Popover.js";
import { Radio, RadioGroup } from "../radio/Radio.js";

const commands: ComposerPanelOption[] = [
  { value: "summarize", label: "/summarize", description: "前のやり取りを要約する" },
  { value: "translate", label: "/translate", description: "入力した文を英語に訳す" },
  { value: "table", label: "/table", description: "答えを表の形で返すように頼む" },
  { value: "clear", label: "/clear", description: "やり取りを消して、新しく始める" },
];

// 入力欄の文字が「/」で始まり、空白を含まない間だけ、その後ろの語でコマンドを絞って開く
function commandQuery(text: string): string | null {
  return text.startsWith("/") && !/\s/.test(text) ? text.slice(1) : null;
}

// Composer（#66）ができるまでは、ネイティブの textarea で入力欄を置く。見た目は Textarea とそろえる
function CommandDemo() {
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState("");
  // Esc キーで閉じたときの文字。文字を変えるまで開き直さない
  const [closedAt, setClosedAt] = useState<string | null>(null);
  const query = commandQuery(text);
  const options = query === null ? [] : commands.filter(command => command.value.startsWith(query.toLowerCase()));
  return (
    <>
      <textarea
        ref={inputRef}
        aria-label="メッセージ"
        rows={3}
        value={text}
        onChange={e => setText(e.target.value)}
        className="block min-h-24 max-h-60 w-full resize-y field-sizing-content rounded-md border border-input bg-background px-4 py-2 text-base leading-relaxed text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
      <ComposerPanel
        anchor={inputRef}
        open={query !== null && closedAt !== text}
        label="コマンド"
        options={options}
        onSelect={option => setText(`/${option.value} `)}
        onClose={() => setClosedAt(text)}
      />
    </>
  );
}

const meta = {
  title: "コンポーザー/ComposerPanel",
  component: ComposerPanel,
  // パネルは入力欄の上に開くので、入力欄を枠の下端に置く
  decorators: [Story => <div className="flex h-96 max-w-xl flex-col justify-end"><Story /></div>],
} satisfies Meta<typeof ComposerPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

// args は render で使わないが、meta の component の型に合わせて渡す
const unused = { anchor: { current: null }, open: false, label: "コマンド", options: [], onSelect: () => {}, onClose: () => {} };

export const Default: Story = { name: "閉じた状態", args: unused, render: () => <CommandDemo /> };

// 開いた状態を見る（スクリーンショットにも使う）。入力欄に「/」を入力して開く
export const Opened: Story = {
  name: "開いた状態",
  args: unused,
  render: () => <CommandDemo />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole("textbox", { name: "メッセージ" }), "/");
  },
};

export const Filtered: Story = {
  name: "入力して絞った状態",
  args: unused,
  render: () => <CommandDemo />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole("textbox", { name: "メッセージ" }), "/t");
  },
};

export const Empty: Story = {
  name: "0件の状態",
  args: unused,
  render: () => <CommandDemo />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole("textbox", { name: "メッセージ" }), "/xyz");
  },
};

// モデルの選択は、ComposerPanel ではなく、Popover と RadioGroup で組む（docs/components/composer-panel.md の COMPONENTS-070）
function ModelDemo() {
  const models = [
    { value: "fast", label: "速い", description: "短い答えをすぐに返す" },
    { value: "standard", label: "標準", description: "ふだんのやり取りに使う" },
    { value: "deep", label: "じっくり", description: "長く考えてから答える" },
  ];
  const [model, setModel] = useState("standard");
  const current = models.find(item => item.value === model)!;
  return (
    <div className="flex">
      <Popover label={`モデル：${current.label}`}>
        <RadioGroup legend="モデル" name="model" value={model} onChange={setModel}>
          {models.map(item => (
            <Radio key={item.value} value={item.value}>
              {item.label}
              <span className="block text-muted-foreground">{item.description}</span>
            </Radio>
          ))}
        </RadioGroup>
      </Popover>
    </div>
  );
}

export const ModelSelect: Story = { name: "モデルの選択", args: unused, render: () => <ModelDemo /> };

export const ModelSelectOpened: Story = {
  name: "モデルの選択（開いた状態）",
  args: unused,
  render: () => <ModelDemo />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "モデル：標準" }));
  },
};
