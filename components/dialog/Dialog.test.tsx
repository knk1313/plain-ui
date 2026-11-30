import { useState } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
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
        <input aria-label="タイトル" />
        <Button onClick={() => setOpen(false)}>キャンセル</Button>
      </Dialog>
    </>
  );
}

// 送信すると、save が終わるまで pending にし、終わったら閉じるフォームのダイアログ。失敗したら開いたまま
function SubmitExample({ save }: { save: () => Promise<unknown> }) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>名前を変更する</Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="名前を変更する" pending={pending}>
        <form
          onSubmit={async event => {
            event.preventDefault();
            setPending(true);
            try {
              await save();
              setOpen(false);
            } catch {
              // 失敗したら閉じずに、もう一度送信できるようにする
            } finally {
              setPending(false);
            }
          }}
        >
          <input aria-label="タイトル" />
          <Button type="submit" pending={pending} pendingLabel="保存中">保存する</Button>
        </form>
      </Dialog>
    </>
  );
}

function ConfirmExample({
  onConfirm = () => {},
  confirmVariant = "danger",
}: {
  onConfirm?: () => void | Promise<unknown>;
  confirmVariant?: "primary" | "danger";
}) {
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
        pendingLabel="削除中"
        confirmVariant={confirmVariant}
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

    const close = screen.getByRole("button", { name: "キャンセル" });
    close.focus();
    fireEvent.click(close);
    expect((dialog as HTMLDialogElement).open).toBe(false);
    expect(document.activeElement).toBe(trigger);
    expect(document.documentElement.style.overflow).toBe("");
  });

  it("右上の閉じるボタン（×）で閉じ、開いた要素へフォーカスを戻す", () => {
    render(<DialogExample />);
    const trigger = open("名前を変更する");
    const close = screen.getByRole("button", { name: "閉じる" });
    close.focus();
    fireEvent.click(close);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("閉じるボタンを中身の後ろに置き、開いた直後のフォーカスが中身の最初の要素に移るようにする", () => {
    render(<DialogExample />);
    open("名前を変更する");
    const dialog = screen.getByRole("dialog");
    const focusables = [...dialog.querySelectorAll("input, button")];
    // showModal() は、中の最初のフォーカスできる要素へフォーカスを移す（jsdom では移らないので、並びで確かめる）
    expect(focusables[0]).toBe(screen.getByRole("textbox", { name: "タイトル" }));
    expect(focusables.at(-1)).toBe(screen.getByRole("button", { name: "閉じる" }));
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

  it("送信中（pending）は、Escキー、暗幕、閉じるボタン（×）のどれでも閉じない。× は押せなくするがフォーカスを保つ", async () => {
    let finish = () => {};
    const save = () => new Promise<void>(resolve => (finish = resolve));
    render(<SubmitExample save={save} />);
    const trigger = open("名前を変更する");
    fireEvent.submit(screen.getByRole("textbox", { name: "タイトル" }).closest("form")!);
    const dialog = screen.getByRole("dialog");
    const close = screen.getByRole("button", { name: "閉じる" });
    expect(close.getAttribute("aria-disabled")).toBe("true");
    expect(close.hasAttribute("disabled")).toBe(false);
    // 閉じてから開き直すのではなく、閉じること自体が起きないのを確かめる
    const closed = vi.fn();
    dialog.addEventListener("close", closed);

    close.focus();
    fireEvent.click(close);
    expect(document.activeElement).toBe(close);
    fireEvent.keyDown(dialog, { key: "Escape" });
    fireEvent.pointerDown(dialog);
    fireEvent.click(dialog);
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect((dialog as HTMLDialogElement).open).toBe(true);
    expect(closed).not.toHaveBeenCalled();

    // 送信が終わったら閉じ、開いた要素へフォーカスを戻す
    await act(async () => finish());
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("送信が失敗して pending が false に戻ったら、× で閉じられる", async () => {
    let fail = () => {};
    const save = () => new Promise<void>((_, reject) => (fail = () => reject(new Error("保存できませんでした"))));
    render(<SubmitExample save={save} />);
    open("名前を変更する");
    fireEvent.submit(screen.getByRole("textbox", { name: "タイトル" }).closest("form")!);
    expect(screen.getByRole("button", { name: "閉じる" }).getAttribute("aria-disabled")).toBe("true");
    await act(async () => fail());
    const close = screen.getByRole("button", { name: "閉じる" });
    expect(close.hasAttribute("aria-disabled")).toBe(false);
    fireEvent.click(close);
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
  it("説明を持つ alertdialog の役割で開き、フォーカスを実行ではなくキャンセルに置く", () => {
    render(<ConfirmExample />);
    open("完全に削除する");
    const dialog = screen.getByRole("alertdialog", { name: "このドキュメントを完全に削除しますか？" });
    expect(dialog.tagName).toBe("DIALOG");
    expect(dialog.getAttribute("aria-describedby")).toBe(screen.getByText("完全に削除すると元に戻せません。").id);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "キャンセル" }));
  });

  it("閉じるボタン（×）を置かない", () => {
    render(<ConfirmExample />);
    open("完全に削除する");
    expect(screen.queryByRole("button", { name: "閉じる" })).toBeNull();
  });

  it("暗幕を押しても閉じない", () => {
    render(<ConfirmExample />);
    open("完全に削除する");
    const dialog = screen.getByRole("alertdialog");
    fireEvent.pointerDown(dialog);
    fireEvent.click(dialog);
    expect(screen.getByRole("alertdialog")).toBeTruthy();
  });

  it("Escキーで閉じ、開いた要素へフォーカスを戻す", () => {
    const onConfirm = vi.fn();
    render(<ConfirmExample onConfirm={onConfirm} />);
    const trigger = open("完全に削除する");
    fireEvent.keyDown(screen.getByRole("alertdialog"), { key: "Escape" });
    expect(screen.queryByRole("alertdialog")).toBeNull();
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
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("実行のボタンの色は、confirmVariant で渡した色になる。省くと型の検査で落ちる", () => {
    // @ts-expect-error confirmVariant は必須。既定の値はない
    const missing = <ConfirmDialog open={false} onClose={() => {}} title="t" description="d" confirmLabel="c" onConfirm={() => {}} />;
    expect(missing).toBeTruthy();

    const { unmount } = render(<ConfirmExample confirmVariant="danger" />);
    const trigger = open("完全に削除する");
    let confirm = screen.getAllByRole("button", { name: "完全に削除する" }).find(button => button !== trigger)!;
    expect(confirm.className).toContain("text-danger-text");
    unmount();

    render(<ConfirmExample confirmVariant="primary" />);
    const trigger2 = open("完全に削除する");
    confirm = screen.getAllByRole("button", { name: "完全に削除する" }).find(button => button !== trigger2)!;
    expect(confirm.className).toContain("bg-primary");
  });

  it("Promise を返すと、終わるまで開いたまま実行のボタンを処理中にし、解決したら閉じる", async () => {
    let resolve!: () => void;
    const onConfirm = vi.fn(() => new Promise<void>(r => (resolve = r)));
    render(<ConfirmExample onConfirm={onConfirm} />);
    const trigger = open("完全に削除する");
    const confirm = screen.getAllByRole("button", { name: "完全に削除する" }).find(button => button !== trigger)!;
    fireEvent.click(confirm);

    const busy = screen.getByRole("button", { name: "削除中" });
    expect(busy).toBe(confirm);
    // 処理中は disabled にせず aria-disabled にし、押したボタンからフォーカスを外さない
    expect(busy.hasAttribute("disabled")).toBe(false);
    expect(busy.getAttribute("aria-disabled")).toBe("true");
    expect(busy.getAttribute("aria-busy")).toBe("true");
    expect(screen.getByRole("button", { name: "キャンセル" }).getAttribute("aria-disabled")).toBe("true");
    // 処理中は、もう一度押しても、Escキーを押しても閉じない
    fireEvent.click(busy);
    expect(onConfirm).toHaveBeenCalledOnce();
    fireEvent.keyDown(screen.getByRole("alertdialog"), { key: "Escape" });
    expect(screen.getByRole("alertdialog")).toBeTruthy();

    await act(async () => resolve());
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("Promise が reject したら、閉じずに理由をダイアログの中に出し、実行のボタンを押せる状態に戻す", async () => {
    const onConfirm = vi.fn(() => Promise.reject(new Error("削除できませんでした。時間をおいてもう一度削除してください。")));
    render(<ConfirmExample onConfirm={onConfirm} />);
    const trigger = open("完全に削除する");
    const confirm = screen.getAllByRole("button", { name: "完全に削除する" }).find(button => button !== trigger)!;
    await act(async () => fireEvent.click(confirm));

    const dialog = screen.getByRole("alertdialog");
    const alert = screen.getByRole("alert");
    expect(dialog.contains(alert)).toBe(true);
    expect(alert.textContent).toBe("削除できませんでした。時間をおいてもう一度削除してください。");
    expect(confirm.hasAttribute("aria-disabled")).toBe(false);
    expect(confirm.hasAttribute("aria-busy")).toBe(false);
    expect(document.activeElement).toBe(confirm);
  });

  it("reject の値に message がないときは、決まった文を出す。開き直すと消える", async () => {
    render(<ConfirmExample onConfirm={() => Promise.reject("x")} />);
    const trigger = open("完全に削除する");
    const confirm = screen.getAllByRole("button", { name: "完全に削除する" }).find(button => button !== trigger)!;
    await act(async () => fireEvent.click(confirm));
    expect(screen.getByRole("alert").textContent).toBe("実行できませんでした。時間をおいてもう一度お試しください。");

    fireEvent.click(screen.getByRole("button", { name: "キャンセル" }));
    open("完全に削除する");
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
