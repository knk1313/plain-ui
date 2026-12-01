import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState, type FormEvent } from "react";
import { Button } from "../button/Button.js";
import { Field } from "../field/Field.js";
import { Input } from "../input/Input.js";
import { ErrorSummary, type ErrorSummaryItem } from "./ErrorSummary.js";

const meta = {
  title: "通知と状態/ErrorSummary",
  component: ErrorSummary,
  args: {
    items: [
      { id: "title", label: "タイトル", message: "タイトルを入力してください。" },
      { id: "share-email", label: "共有する相手のメールアドレス", message: "メールアドレスを、name@example.com の形で入力してください。" },
    ],
  },
} satisfies Meta<typeof ErrorSummary>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Answer: Story = {
  name: "質問への回答",
  args: {
    noun: "回答",
    items: [
      { id: "q-features", label: "よく使う機能を、すべて選択してください", message: "1つ以上選択してください。" },
      { id: "q-reason", label: "使い始めた理由", message: "回答を入力してください。" },
    ],
  },
};

const fields = [
  { id: "summary-title", label: "タイトル" },
  { id: "summary-email", label: "共有する相手のメールアドレス" },
];

function validate(id: string, value: string): string | undefined {
  if (id === "summary-title") return value.trim() ? undefined : "タイトルを入力してください。";
  return /^[^@\s]+@[^@\s]+$/.test(value) ? undefined : "メールアドレスを、name@example.com の形で入力してください。";
}

// 送信したときにエラーが2つ以上あればまとめを作り、最初のエラーの入力欄へフォーカスを移す。直したものはまとめから外す
function FormExample() {
  const [values, setValues] = useState<Record<string, string>>({ "summary-title": "", "summary-email": "" });
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [summary, setSummary] = useState<string[]>([]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next = Object.fromEntries(fields.map(field => [field.id, validate(field.id, values[field.id] ?? "")]));
    const invalid = fields.filter(field => next[field.id]).map(field => field.id);
    setErrors(next);
    setSummary(invalid.length >= 2 ? invalid : []);
    if (invalid.length > 0) document.getElementById(invalid[0]!)?.focus();
  };

  const change = (id: string, value: string) => {
    setValues(current => ({ ...current, [id]: value }));
    if (errors[id]) setErrors(current => ({ ...current, [id]: validate(id, value) }));
  };

  const items: ErrorSummaryItem[] = fields
    .filter(field => summary.includes(field.id) && errors[field.id])
    .map(field => ({ id: field.id, label: field.label, message: errors[field.id]! }));

  return (
    <form noValidate onSubmit={submit} className="max-w-lg space-y-6">
      <ErrorSummary items={items} />
      <div className="space-y-4">
        {fields.map(field => (
          <Field key={field.id} id={field.id} label={field.label} required error={errors[field.id]}>
            <Input value={values[field.id]} onChange={event => change(field.id, event.target.value)} />
          </Field>
        ))}
      </div>
      <Button type="submit" variant="primary">共有する</Button>
    </form>
  );
}

// 空のまま送信して、まとめを出す
export const InForm: Story = {
  name: "フォームの中",
  args: { items: [] },
  render: () => <FormExample />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "共有する" }));
    await canvas.findByRole("alert");
  },
};
