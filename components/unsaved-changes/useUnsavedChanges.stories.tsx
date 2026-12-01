import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Button } from "../button/Button.js";
import { Field } from "../field/Field.js";
import { Input } from "../input/Input.js";
import { TextLink } from "../text-link/TextLink.js";
import { useUnsavedChanges } from "./useUnsavedChanges.js";

const meta = {
  title: "操作と入力/useUnsavedChanges",
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const savedTitle = "週次の定例の議事録";

// 編集の画面の見本。ルーターの代わりに、移った先の画面名を state で持つ。
// 戻り先のリンクを押したときに confirmLeave を呼び、変更があれば確認を出す
function EditExample() {
  const [page, setPage] = useState<"edit" | "list">("edit");
  const [saved, setSaved] = useState(savedTitle);
  const [value, setValue] = useState(savedTitle);
  const { confirmLeave, confirmDialog } = useUnsavedChanges(value !== saved);

  if (page === "list") {
    return (
      <div className="space-y-4">
        <p>ドキュメントの一覧に移りました。</p>
        <Button
          onClick={() => {
            setValue(saved);
            setPage("edit");
          }}
        >
          編集の画面に戻る
        </Button>
      </div>
    );
  }

  return (
    <form
      className="max-w-md space-y-6"
      onSubmit={event => {
        event.preventDefault();
        setSaved(value);
      }}
    >
      <p>
        <TextLink
          href="/documents"
          onClick={event => {
            event.preventDefault();
            confirmLeave(() => setPage("list"));
          }}
        >
          ドキュメントの一覧に戻る
        </TextLink>
      </p>
      <Field id="unsaved-title" label="タイトル" required>
        <Input value={value} onChange={event => setValue(event.target.value)} />
      </Field>
      <Button type="submit" variant="primary">保存する</Button>
      {confirmDialog}
    </form>
  );
}

export const Default: Story = {
  name: "画面を離れるときの確認",
  render: () => <EditExample />,
};

// 入力してから戻り先のリンクを押し、確認のダイアログを開いた状態を見る
export const Confirming: Story = {
  ...Default,
  name: "画面を離れるときの確認（開いた状態）",
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole("textbox", { name: /タイトル/ }), "（改）");
    await userEvent.click(canvas.getByRole("link", { name: "ドキュメントの一覧に戻る" }));
    await canvas.findByRole("alertdialog");
  },
};
