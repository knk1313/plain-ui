import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Button } from "../button/Button.js";
import { Field } from "../field/Field.js";
import { Input } from "../input/Input.js";
import { ConfirmDialog } from "./ConfirmDialog.js";
import { Dialog } from "./Dialog.js";

const meta = {
  title: "ダイアログ/Dialog",
  component: Dialog,
} satisfies Meta<typeof Dialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Form: Story = {
  name: "フォーム",
  args: { open: false, onClose: () => {}, title: "名前を変更する", children: null },
  render: function Render() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button onClick={() => setOpen(true)}>名前を変更する</Button>
        <Dialog open={open} onClose={() => setOpen(false)} title="名前を変更する">
          <form
            className="space-y-6"
            onSubmit={event => {
              event.preventDefault();
              setOpen(false);
            }}
          >
            <Field id="dialog-title" label="タイトル" required>
              <Input defaultValue="週次の定例の議事録" />
            </Field>
            <div className="flex flex-wrap justify-end gap-2">
              <Button onClick={() => setOpen(false)}>キャンセル</Button>
              <Button type="submit" variant="primary">保存する</Button>
            </div>
          </form>
        </Dialog>
      </>
    );
  },
};

export const Confirm: Story = {
  name: "確認",
  args: { open: false, onClose: () => {}, title: "このドキュメントを完全に削除しますか？", children: null },
  render: function Render() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button variant="danger" onClick={() => setOpen(true)}>完全に削除する</Button>
        <ConfirmDialog
          open={open}
          onClose={() => setOpen(false)}
          title="このドキュメントを完全に削除しますか？"
          description="完全に削除すると元に戻せません。"
          confirmLabel="完全に削除する"
          onConfirm={() => {}}
        />
      </>
    );
  },
};

export const LongContent: Story = {
  name: "長い中身",
  args: { open: false, onClose: () => {}, title: "利用規約", children: null },
  render: function Render() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button onClick={() => setOpen(true)}>利用規約を読む</Button>
        <Dialog open={open} onClose={() => setOpen(false)} title="利用規約">
          <div className="space-y-4">
            {Array.from({ length: 20 }, (_, i) => (
              <p key={i} className="leading-relaxed">第{i + 1}条　この規約は、ドキュメントを共有するときの決まりを定めます。</p>
            ))}
          </div>
          <div className="flex justify-end">
            <Button onClick={() => setOpen(false)}>閉じる</Button>
          </div>
        </Dialog>
      </>
    );
  },
};

// 開いた状態を見る（スクリーンショットにも使う）。開くボタンを押して開く
export const FormOpened: Story = {
  ...Form,
  name: "フォーム（開いた状態）",
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "名前を変更する" }));
  },
};

export const ConfirmOpened: Story = {
  ...Confirm,
  name: "確認（開いた状態）",
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "完全に削除する" }));
  },
};
