import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { Button } from "../button/Button.js";
import { ConfirmDialog } from "./ConfirmDialog.js";
import { Dialog } from "./Dialog.js";

// jsdom の <dialog> は showModal() と close() を持たない。ブラウザの振る舞いのうち、
// テストに要る分だけを足す：open の切り替え、close イベント、Escキーで cancel から close へ進むこと
beforeAll(() => {
  const proto = HTMLDialogElement.prototype;
  if (typeof proto.showModal === "function") return;
  proto.showModal = function (this: HTMLDialogElement) {
    this.open = true;
  };
  proto.close = function (this: HTMLDialogElement) {
    if (!this.open) return;
    this.open = false;
    this.dispatchEvent(new Event("close"));
  };
  document.addEventListener("keydown", event => {
    const dialog = document.querySelector<HTMLDialogElement>("dialog[open]");
    if (event.key !== "Escape" || !dialog) return;
    if (dialog.dispatchEvent(new Event("cancel", { cancelable: true }))) dialog.close();
  });
});

function DialogExample() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>名前を変更する</Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="名前を変更する">
        <Button onClick={() => setOpen(false)}>閉じる</Button>
      </Dialog>
    </>
  );
}

function ConfirmExample({ onConfirm = () => {} }: { onConfirm?: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>完全に削除する</Button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        title="このドキュメントを完全に削除しますか？"
        description="完全に削除すると元に戻せません。"
        confirmLabel="完全に削除する"
        onConfirm={onConfirm}
      />
    </>
  );
}

function open(name: string) {
  const trigger = screen.getByRole("button", { name });
  trigger.focus();
  fireEvent.click(trigger);
  return trigger;
}

describe("Dialog", () => {
  it("見出しの名前を持つ dialog の役割で開き、閉じると開いた要素へフォーカスを戻す", () => {
    render(<DialogExample />);
    expect(screen.queryByRole("dialog")).toBeNull();
    const trigger = open("名前を変更する");
    const dialog = screen.getByRole("dialog", { name: "名前を変更する" });
    expect(screen.getByRole("heading", { level: 2, name: "名前を変更する" })).toBeTruthy();
    expect(document.documentElement.style.overflow).toBe("hidden");

    const close = screen.getByRole("button", { name: "閉じる" });
    close.focus();
    fireEvent.click(close);
    expect((dialog as HTMLDialogElement).open).toBe(false);
    expect(document.activeElement).toBe(trigger);
    expect(document.documentElement.style.overflow).toBe("");
  });

  it("Escキーで閉じる", () => {
    render(<DialogExample />);
    const trigger = open("名前を変更する");
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("暗幕を押すと閉じる", () => {
    render(<DialogExample />);
    open("名前を変更する");
    const dialog = screen.getByRole("dialog");
    fireEvent.pointerDown(dialog);
    fireEvent.click(dialog);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("中で押し始めて暗幕の上で離しても閉じない", () => {
    render(<DialogExample />);
    open("名前を変更する");
    const dialog = screen.getByRole("dialog");
    fireEvent.pointerDown(screen.getByRole("heading"));
    fireEvent.click(dialog);
    expect(screen.getByRole("dialog")).toBeTruthy();
  });
});

describe("ConfirmDialog", () => {
  it("説明を持つ dialog の役割で開き、フォーカスを実行ではなくキャンセルに置く", () => {
    render(<ConfirmExample />);
    open("完全に削除する");
    const dialog = screen.getByRole("dialog", { name: "このドキュメントを完全に削除しますか？" });
    expect(dialog.getAttribute("aria-describedby")).toBe(screen.getByText("完全に削除すると元に戻せません。").id);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "キャンセル" }));
  });

  it("暗幕を押しても閉じない", () => {
    render(<ConfirmExample />);
    open("完全に削除する");
    const dialog = screen.getByRole("dialog");
    fireEvent.pointerDown(dialog);
    fireEvent.click(dialog);
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("Escキーで閉じ、開いた要素へフォーカスを戻す", () => {
    const onConfirm = vi.fn();
    render(<ConfirmExample onConfirm={onConfirm} />);
    const trigger = open("完全に削除する");
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("実行のボタンで onConfirm を呼んで閉じ、開いた要素へフォーカスを戻す", () => {
    const onConfirm = vi.fn();
    render(<ConfirmExample onConfirm={onConfirm} />);
    const trigger = open("完全に削除する");
    const confirm = screen.getAllByRole("button", { name: "完全に削除する" }).find(button => button !== trigger)!;
    confirm.focus();
    fireEvent.click(confirm);
    expect(onConfirm).toHaveBeenCalledOnce();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });
});
