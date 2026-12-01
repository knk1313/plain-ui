import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Button } from "../button/Button.js";
import { Dialog } from "../dialog/Dialog.js";
import { ToastProvider, useToast } from "./Toast.js";

const meta = {
  title: "通知と状態/Toast",
  component: ToastProvider,
  args: { children: null },
  decorators: [Story => <ToastProvider><Story /></ToastProvider>],
} satisfies Meta<typeof ToastProvider>;

export default meta;
type Story = StoryObj<typeof meta>;

function SaveButton() {
  const toast = useToast();
  return <Button onClick={() => toast("保存しました。")}>保存する</Button>;
}

function TrashButton() {
  const toast = useToast();
  return (
    <Button onClick={() => toast("ゴミ箱に移動しました。", { action: { label: "元に戻す", onClick: () => {} } })}>
      ゴミ箱に移動する
    </Button>
  );
}

function CountButton() {
  const toast = useToast();
  const [count, setCount] = useState(0);
  return (
    <Button
      onClick={() => {
        const next = count + 1;
        setCount(next);
        toast(`${next}件目を保存しました。`);
      }}
    >
      保存する
    </Button>
  );
}

export const Default: Story = {
  name: "完了を知らせる",
  render: () => <SaveButton />,
};

export const WithAction: Story = {
  name: "元に戻す操作を含む（10秒）",
  render: () => <TrashButton />,
};

// 開いた状態を見る（スクリーンショットにも使う）。出すボタンを押して出す
export const Opened: Story = {
  name: "出した状態",
  render: () => (
    <div className="flex gap-2">
      <SaveButton />
      <TrashButton />
    </div>
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "保存する" }));
    await userEvent.click(canvas.getByRole("button", { name: "ゴミ箱に移動する" }));
  },
};

function LongMessageButton() {
  const toast = useToast();
  return (
    <Button onClick={() => toast("「週次の定例の議事録（11月17日）」と、ほか2件のドキュメントを、チームの共有フォルダに移動しました。")}>
      移動する
    </Button>
  );
}

// 文が折り返しても、閉じるボタンは文の1行目に揃える
export const LongMessage: Story = {
  name: "折り返す文を出した状態",
  render: () => <LongMessageButton />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "移動する" }));
  },
};

// 上限の3件を超えて出すと、古いものから消える。新しいものが上に並ぶ
export const Stacked: Story = {
  name: "上限を超えて出した状態",
  render: () => <CountButton />,
  play: async ({ canvas, userEvent }) => {
    const button = canvas.getByRole("button", { name: "保存する" });
    for (let i = 0; i < 4; i++) await userEvent.click(button);
  },
};

function DialogWithToast() {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>タイトルを変更する</Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="タイトルを変更する">
        <div className="flex justify-end gap-2">
          {/* モーダルのダイアログを開いている間は、押さなくてよいトーストだけを出す */}
          <Button onClick={() => toast("下書きを保存しました。")}>下書きを保存する</Button>
          <Button variant="primary" onClick={() => setOpen(false)}>閉じる</Button>
        </div>
      </Dialog>
    </>
  );
}

// トーストは、ダイアログと暗幕の後ろに隠れず、手前に見える
export const OverDialog: Story = {
  name: "ダイアログを開いている間に出した状態",
  render: () => <DialogWithToast />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "タイトルを変更する" }));
    await userEvent.click(await canvas.findByRole("button", { name: "下書きを保存する" }));
  },
};
