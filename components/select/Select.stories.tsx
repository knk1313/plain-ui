import type { Meta, StoryObj } from "@storybook/react-vite";
import { Select } from "./Select.js";
import { Field } from "../field/Field.js";
import { Input } from "../input/Input.js";

const folders = (
  <>
    <option value="minutes">議事録</option>
    <option value="specs">仕様書</option>
    <option value="reports">週次の報告</option>
    <option value="manuals">手順書</option>
    <option value="contracts">契約書</option>
    <option value="archive">保管済み（2025年度より前の、更新しないドキュメント）</option>
  </>
);

const meta = {
  title: "操作と入力/Select",
  component: Select,
  args: { "aria-label": "保存先のフォルダ", defaultValue: "minutes", children: folders },
  decorators: [Story => <div className="max-w-md"><Story /></div>],
} satisfies Meta<typeof Select>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Invalid: Story = { name: "エラー", args: { "aria-invalid": true } };
export const Disabled: Story = { name: "押せない", args: { disabled: true } };
export const LongText: Story = { name: "長い選択肢", args: { defaultValue: "archive" } };
// まだ選んでいない状態。先頭に選べない空の選択肢を置き、文字を muted-foreground にする
// meta の defaultValue を外さないと、空の選択肢ではなく議事録を選んだ状態で始まる
export const Placeholder: Story = {
  name: "未選択",
  args: { placeholder: "選択してください" },
  render: ({ defaultValue: _defaultValue, ...args }) => <Select {...args} />,
};

// 開いた状態のストーリーは作らない。選択肢のリスト（::picker(select)）は利用者の操作でしか開かず、
// play の合成のクリックでは開かないため。開いた見た目は、対応するブラウザーで既定のストーリーを押して確かめる

export const WithField: Story = {
  name: "フォーム",
  render: () => (
    <form className="space-y-4">
      <Field id="form-title" label="タイトル" required><Input defaultValue="週次の定例の議事録" /></Field>
      <Field id="form-folder" label="保存先のフォルダ" required>
        <Select placeholder="選択してください">{folders}</Select>
      </Field>
      <Field id="form-folder-required" label="共有するフォルダ" required error="共有するフォルダを選択してください。">
        <Select placeholder="選択してください">{folders}</Select>
      </Field>
      <Field id="form-folder-error" label="移動先のフォルダ" error="今と同じフォルダです。別のフォルダを選択してください。">
        <Select defaultValue="specs">{folders}</Select>
      </Field>
    </form>
  ),
};
