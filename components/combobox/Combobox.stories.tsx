import type { Meta, StoryObj } from "@storybook/react-vite";
import { Combobox, type ComboboxOption } from "./Combobox.js";
import { Field } from "../field/Field.js";
import { Input } from "../input/Input.js";

// 16人以上から、名前で探して選ぶ（docs/components/choosing.md の「選ぶ部品の使い分け」）
const members: ComboboxOption[] = [
  "山田 太郎", "佐藤 花子", "鈴木 一郎", "高橋 美咲", "田中 健太", "伊藤 さくら", "渡辺 翔", "中村 葵",
  "小林 大輔", "加藤 結衣", "吉田 拓海", "山本 楓", "松本 蓮", "井上 陽菜", "木村 悠斗", "林 美月",
  "清水 颯太", "山口 千尋（2026年4月から育児休業中。復帰は2027年4月の予定）",
].map((label, index) => ({ value: `member-${index + 1}`, label }));

const meta = {
  title: "操作と入力/Combobox",
  component: Combobox,
  args: { "aria-label": "担当者", options: members },
  decorators: [Story => <div className="max-w-md"><Story /></div>],
} satisfies Meta<typeof Combobox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Selected: Story = { name: "選んだ状態", args: { defaultValue: "member-3" } };
export const Invalid: Story = { name: "エラー", args: { "aria-invalid": true } };
export const Disabled: Story = { name: "押せない", args: { disabled: true, defaultValue: "member-3" } };

// 開いた状態を見る（スクリーンショットにも使う）。入力欄を押して開く
export const Opened: Story = {
  name: "開いた状態",
  args: { defaultValue: "member-3" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("combobox"));
  },
};

export const Filtered: Story = {
  name: "入力して絞った状態",
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole("combobox"), "山");
  },
};

export const Empty: Story = {
  name: "0件の状態",
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole("combobox"), "該当なし");
  },
};

export const WithField: Story = {
  name: "フォーム",
  render: () => (
    <form className="space-y-4">
      <Field id="form-title" label="タイトル" required><Input defaultValue="週次の定例の議事録" /></Field>
      <Field id="form-assignee" label="担当者" required>
        <Combobox name="assignee" options={members} defaultValue="member-1" />
      </Field>
      <Field id="form-reviewer" label="確認する人" error="担当者と別の人を選択してください。">
        <Combobox name="reviewer" options={members} defaultValue="member-1" />
      </Field>
    </form>
  ),
};
