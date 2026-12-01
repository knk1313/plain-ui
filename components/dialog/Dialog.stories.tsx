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

// フォームのダイアログの見本。save を差し替えて、送信中の見た目を作る。
// 送信している間は Dialog の pending で閉じなくし、送信のボタンを Button の pending で処理中にする。
// 開いたときの値と違う間は dirty にし、閉じる前に確認を出す。キャンセルのボタンには、children の関数が受け取る close を渡す
const savedTitle = "週次の定例の議事録";

function FormExample({ save }: { save: () => Promise<unknown> }) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [value, setValue] = useState(savedTitle);
  return (
    <>
      <Button
        onClick={() => {
          setValue(savedTitle);
          setOpen(true);
        }}
      >
        タイトルを変更する
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="タイトルを変更する" pending={pending} dirty={value !== savedTitle}>
        {close => (
          <form
            className="space-y-6"
            onSubmit={async event => {
              event.preventDefault();
              setPending(true);
              try {
                await save();
                setOpen(false);
              } finally {
                setPending(false);
              }
            }}
          >
            <Field id="dialog-title" label="タイトル" required>
              <Input value={value} onChange={event => setValue(event.target.value)} />
            </Field>
            <div className="flex flex-wrap justify-end gap-2">
              <Button onClick={close} disabled={pending}>キャンセル</Button>
              <Button type="submit" variant="primary" pending={pending} pendingLabel="保存中">保存する</Button>
            </div>
          </form>
        )}
      </Dialog>
    </>
  );
}

export const Form: Story = {
  name: "フォーム",
  args: { open: false, onClose: () => {}, title: "タイトルを変更する", children: null },
  // 保存すると1秒の送信中を経て閉じる
  render: () => <FormExample save={() => new Promise(resolve => setTimeout(resolve, 1000))} />,
};

// 確認のダイアログの見本。onConfirm を差し替えて、処理中と失敗の見た目を作る
function ConfirmExample({ onConfirm }: { onConfirm: () => void | Promise<unknown> }) {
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
        pendingLabel="削除中"
        confirmVariant="danger"
        onConfirm={onConfirm}
      />
    </>
  );
}

export const Confirm: Story = {
  name: "確認",
  args: { open: false, onClose: () => {}, title: "このドキュメントを完全に削除しますか？", children: null },
  // 押すと1秒の処理中を経て閉じる
  render: () => <ConfirmExample onConfirm={() => new Promise(resolve => setTimeout(resolve, 1000))} />,
};

// 取り消せる操作の確認。実行のボタンは primary にする。
// 取り消せる操作に確認を出すのは、まとめて行う影響の大きい操作と、ほかの人に影響する操作だけ（docs/interaction/before.md）
export const ConfirmReversible: Story = {
  name: "確認（取り消せる操作）",
  args: { open: false, onClose: () => {}, title: "3件のドキュメントをゴミ箱に移動しますか？", children: null },
  render: function Render() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button onClick={() => setOpen(true)}>3件をゴミ箱に移動する</Button>
        <ConfirmDialog
          open={open}
          onClose={() => setOpen(false)}
          title="3件のドキュメントをゴミ箱に移動しますか？"
          description="ゴミ箱のドキュメントは、30日後に完全に削除されます。それまではゴミ箱から元に戻せます。"
          confirmLabel="ゴミ箱に移動する"
          pendingLabel="移動中"
          confirmVariant="primary"
          onConfirm={() => new Promise(resolve => setTimeout(resolve, 1000))}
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
    await userEvent.click(canvas.getByRole("button", { name: "タイトルを変更する" }));
  },
};

// 送信が終わらないまま止めて、送信中の見た目を見る。Escキー、暗幕、× では閉じない
export const FormPending: Story = {
  ...Form,
  name: "フォーム（送信中）",
  render: () => <FormExample save={() => new Promise(() => {})} />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "タイトルを変更する" }));
    const dialog = await canvas.findByRole("dialog");
    const submit = [...dialog.querySelectorAll("button")].find(button => button.textContent?.includes("保存する"))!;
    await userEvent.click(submit);
  },
};

// 保存していない変更があるまま閉じようとしたときに、変更を破棄するかの確認を重ねて出す
export const FormDirtyClosing: Story = {
  ...Form,
  name: "フォーム（閉じる前の確認）",
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "タイトルを変更する" }));
    const dialog = await canvas.findByRole("dialog");
    const input = dialog.querySelector("input")!;
    await userEvent.type(input, "（改）");
    // Escキー、暗幕、キャンセルでも同じ確認を出す。ここでは閉じるボタン（×）で閉じようとする
    await userEvent.click(canvas.getByRole("button", { name: "閉じる" }));
    await canvas.findByRole("alertdialog");
  },
};

export const ConfirmOpened: Story = {
  ...Confirm,
  name: "確認（開いた状態）",
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "完全に削除する" }));
  },
};

export const ConfirmReversibleOpened: Story = {
  ...ConfirmReversible,
  name: "確認（取り消せる操作、開いた状態）",
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "3件をゴミ箱に移動する" }));
  },
};

// 処理が終わらないまま止めて、処理中の見た目を見る
export const ConfirmPending: Story = {
  ...Confirm,
  name: "確認（処理中）",
  render: () => <ConfirmExample onConfirm={() => new Promise(() => {})} />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "完全に削除する" }));
    const dialog = await canvas.findByRole("alertdialog");
    const confirm = [...dialog.querySelectorAll("button")].find(button => button.textContent?.includes("完全に削除する"))!;
    await userEvent.click(confirm);
  },
};

// 失敗したときに、ダイアログの中に理由を出す
export const ConfirmFailed: Story = {
  ...Confirm,
  name: "確認（失敗）",
  render: () => (
    <ConfirmExample onConfirm={() => Promise.reject(new Error("削除できませんでした。時間をおいてもう一度削除してください。"))} />
  ),
  play: ConfirmPending.play,
};
