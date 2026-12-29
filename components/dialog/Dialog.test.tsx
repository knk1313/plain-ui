import { useState } from "react";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { Button } from "../button/Button.js";
import { ConfirmDialog } from "./ConfirmDialog.js";
import { Dialog } from "./Dialog.js";
import { installDialogPolyfill } from "../../test/dialog.js";

beforeAll(installDialogPolyfill);

function DialogExample() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>タイトルを変更する</Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="タイトルを変更する">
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
      <Button onClick={() => setOpen(true)}>タイトルを変更する</Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="タイトルを変更する" pending={pending}>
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
          <Button onClick={() => setOpen(false)} disabled={pending}>キャンセル</Button>
          <Button type="submit" pending={pending} pendingLabel="保存中">保存する</Button>
        </form>
      </Dialog>
    </>
  );
}

// 保存していない変更がある間 dirty にするフォームのダイアログ。キャンセルには children の関数が受け取る close を渡す
function DirtyExample({ onClose = () => {} }: { onClose?: () => void }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  return (
    <>
      <Button onClick={() => setOpen(true)}>タイトルを変更する</Button>
      <Dialog
        open={open}
        onClose={() => {
          onClose();
          setOpen(false);
        }}
        title="タイトルを変更する"
        dirty={value !== ""}
      >
        {close => (
          <>
            <input aria-label="タイトル" value={value} onChange={event => setValue(event.target.value)} />
            <Button onClick={close}>キャンセル</Button>
          </>
        )}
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
    const trigger = open("タイトルを変更する");
    const dialog = screen.getByRole("dialog", { name: "タイトルを変更する" });
    expect(screen.getByRole("heading", { level: 2, name: "タイトルを変更する" })).toBeTruthy();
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
    const trigger = open("タイトルを変更する");
    const close = screen.getByRole("button", { name: "閉じる" });
    close.focus();
    fireEvent.click(close);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("閉じるボタンを中身の後ろに置き、開いた直後のフォーカスが中身の最初の要素に移るようにする", () => {
    render(<DialogExample />);
    open("タイトルを変更する");
    const dialog = screen.getByRole("dialog");
    const focusables = [...dialog.querySelectorAll("input, button")];
    // showModal() は、中の最初のフォーカスできる要素へフォーカスを移す（jsdom では移らないので、並びで確かめる）
    expect(focusables[0]).toBe(screen.getByRole("textbox", { name: "タイトル" }));
    expect(focusables.at(-1)).toBe(screen.getByRole("button", { name: "閉じる" }));
  });

  it("Escキーで閉じる", () => {
    render(<DialogExample />);
    const trigger = open("タイトルを変更する");
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("暗幕を押すと閉じる", () => {
    render(<DialogExample />);
    open("タイトルを変更する");
    const dialog = screen.getByRole("dialog");
    fireEvent.pointerDown(dialog);
    fireEvent.click(dialog);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("送信中（pending）は、Escキー、暗幕、閉じるボタン（×）のどれでも閉じない。× は押せなくするがフォーカスを保つ", async () => {
    let finish = () => {};
    const save = () => new Promise<void>(resolve => (finish = resolve));
    render(<SubmitExample save={save} />);
    const trigger = open("タイトルを変更する");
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

    // 中身のキャンセルも、disabled の属性ではなく aria-disabled にし、フォーカスを保ったまま押しても閉じない
    const cancel = screen.getByRole("button", { name: "キャンセル" });
    expect(cancel.hasAttribute("disabled")).toBe(false);
    expect(cancel.getAttribute("aria-disabled")).toBe("true");
    cancel.focus();
    fireEvent.click(cancel);
    expect(document.activeElement).toBe(cancel);
    expect((dialog as HTMLDialogElement).open).toBe(true);

    // 送信が終わったら閉じ、開いた要素へフォーカスを戻す
    await act(async () => finish());
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("送信が失敗して pending が false に戻ったら、× で閉じられる", async () => {
    let fail = () => {};
    const save = () => new Promise<void>((_, reject) => (fail = () => reject(new Error("保存できませんでした"))));
    render(<SubmitExample save={save} />);
    open("タイトルを変更する");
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
    open("タイトルを変更する");
    const dialog = screen.getByRole("dialog");
    fireEvent.pointerDown(screen.getByRole("heading"));
    fireEvent.click(dialog);
    expect(screen.getByRole("dialog")).toBeTruthy();
  });
});

// ダイアログの中に置いた確認や、ファイルを選ぶ窓を閉じたときに、外側まで閉じないこと。
// React は、ダイアログの close と cancel を、部品の親子の順に外側のハンドラーへも届ける
describe("ダイアログの中で、別のものを閉じたとき", () => {
  function NestedExample({ onClose, dirty }: { onClose: () => void; dirty?: boolean }) {
    const [confirming, setConfirming] = useState(true);
    return (
      <Dialog open onClose={onClose} title="設定" dirty={dirty}>
        <ConfirmDialog
          open={confirming}
          onClose={() => setConfirming(false)}
          title="この会話を削除しますか？"
          description="元に戻せません。"
          confirmLabel="削除する"
          confirmVariant="danger"
          onConfirm={() => {}}
        />
      </Dialog>
    );
  }

  it.each([
    ["キャンセルで閉じても", "キャンセル"],
    ["実行して閉じても", "削除する"],
  ])("中に置いた確認を%s、外側のダイアログは閉じない", (_, name) => {
    const onClose = vi.fn();
    render(<NestedExample onClose={onClose} />);
    fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(onClose).not.toHaveBeenCalled();
    expect((screen.getByRole("dialog") as HTMLDialogElement).open).toBe(true);
  });

  it("中に置いた確認をEscキーで閉じても、外側のダイアログは閉じず、破棄の確認も出さない", () => {
    const onClose = vi.fn();
    render(<NestedExample onClose={onClose} dirty />);
    // ブラウザは、いちばん手前のダイアログに cancel を起こしてから閉じる
    const confirm = screen.getByRole<HTMLDialogElement>("alertdialog");
    act(() => {
      if (confirm.dispatchEvent(new Event("cancel", { cancelable: true }))) confirm.close();
    });
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(onClose).not.toHaveBeenCalled();
    expect((screen.getByRole("dialog") as HTMLDialogElement).open).toBe(true);
  });

  it("ファイルを選ぶ窓を、選ばずに閉じても、破棄の確認を出さない", () => {
    const onClose = vi.fn();
    render(
      <Dialog open onClose={onClose} title="申請する" dirty>
        <input type="file" aria-label="添付ファイル" />
      </Dialog>,
    );
    // <input type="file"> の cancel は、<dialog> の cancel と違い、DOM の親へも伝わる
    fireEvent(screen.getByLabelText("添付ファイル"), new Event("cancel", { bubbles: true }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe("Dialog の dirty", () => {
  function edit() {
    fireEvent.change(screen.getByRole("textbox", { name: "タイトル" }), { target: { value: "週次の定例" } });
  }

  it("変更がないときは、children の関数が受け取る close ですぐに閉じる", () => {
    const onClose = vi.fn();
    render(<DirtyExample onClose={onClose} />);
    const trigger = open("タイトルを変更する");
    fireEvent.click(screen.getByRole("button", { name: "キャンセル" }));
    expect(onClose).toHaveBeenCalledOnce();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it.each([
    ["Escキー", () => fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" })],
    ["暗幕", () => {
      const dialog = screen.getByRole("dialog");
      fireEvent.pointerDown(dialog);
      fireEvent.click(dialog);
    }],
    ["閉じるボタン（×）", () => fireEvent.click(screen.getByRole("button", { name: "閉じる" }))],
    ["キャンセルのボタン", () => fireEvent.click(screen.getByRole("button", { name: "キャンセル" }))],
  ])("変更があるときは、%sで閉じずに、決まった文言の確認を重ねて出す", (_, attemptClose) => {
    const onClose = vi.fn();
    render(<DirtyExample onClose={onClose} />);
    open("タイトルを変更する");
    edit();
    const dialog = screen.getByRole("dialog") as HTMLDialogElement;
    attemptClose();
    expect(onClose).not.toHaveBeenCalled();
    expect(dialog.open).toBe(true);
    const confirm = screen.getByRole("alertdialog", { name: "保存していない変更を破棄しますか？" });
    expect(screen.getByText("閉じると、入力した内容は元に戻せません。")).toBeTruthy();
    // 開いた直後のフォーカスは、破棄ではなくキャンセルに置く（ConfirmDialog の決まり）
    expect(document.activeElement).toBe(within(confirm).getByRole("button", { name: "キャンセル" }));
    expect(within(confirm).getByRole("button", { name: "変更を破棄する" }).className).toContain("text-danger-text");
  });

  it("確認でキャンセルを押すと、確認だけを閉じ、閉じようとした要素へフォーカスを戻す", () => {
    const onClose = vi.fn();
    render(<DirtyExample onClose={onClose} />);
    open("タイトルを変更する");
    edit();
    const close = screen.getByRole("button", { name: "閉じる" });
    close.focus();
    fireEvent.click(close);
    const confirm = screen.getByRole("alertdialog");
    fireEvent.click(within(confirm).getByRole("button", { name: "キャンセル" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect((screen.getByRole("dialog") as HTMLDialogElement).open).toBe(true);
    expect(onClose).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(close);
    // 入力した値は残る
    expect((screen.getByRole("textbox", { name: "タイトル" }) as HTMLInputElement).value).toBe("週次の定例");
  });

  it("確認をEscキーで閉じても、下のダイアログは開いたままにする", () => {
    const onClose = vi.fn();
    render(<DirtyExample onClose={onClose} />);
    open("タイトルを変更する");
    edit();
    fireEvent.click(screen.getByRole("button", { name: "閉じる" }));
    fireEvent.keyDown(screen.getByRole("alertdialog"), { key: "Escape" });
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("確認で変更を破棄すると、両方を閉じて onClose を呼び、開いた要素へフォーカスを戻す", () => {
    const onClose = vi.fn();
    render(<DirtyExample onClose={onClose} />);
    const trigger = open("タイトルを変更する");
    edit();
    const cancel = screen.getByRole("button", { name: "キャンセル" });
    cancel.focus();
    fireEvent.click(cancel);
    const discard = within(screen.getByRole("alertdialog")).getByRole("button", { name: "変更を破棄する" });
    discard.focus();
    fireEvent.click(discard);
    expect(onClose).toHaveBeenCalledOnce();
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);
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
    // キャンセルも disabled の属性ではなく aria-disabled にし、フォーカスを外さない。押しても閉じない
    const cancel = screen.getByRole("button", { name: "キャンセル" });
    expect(cancel.getAttribute("aria-disabled")).toBe("true");
    expect(cancel.hasAttribute("disabled")).toBe(false);
    cancel.focus();
    fireEvent.click(cancel);
    expect(document.activeElement).toBe(cancel);
    expect(screen.getByRole("alertdialog")).toBeTruthy();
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
    expect(screen.getByRole("alert").textContent).toBe("実行できませんでした。時間をおいてもう一度実行してください。");

    fireEvent.click(screen.getByRole("button", { name: "キャンセル" }));
    open("完全に削除する");
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

// 編集のダイアログの中のボタンから確認のダイアログを開き、実行したら両方を閉じる画面。
// 確認を編集の後ろに置くと、React の後片付けは編集（下）が先になる
function StackedExample({ confirmFirst = false }: { confirmFirst?: boolean }) {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const confirm = (
    <ConfirmDialog
      open={confirming}
      onClose={() => setConfirming(false)}
      title="このドキュメントを完全に削除しますか？"
      description="元に戻せません。"
      confirmLabel="完全に削除する"
      confirmVariant="danger"
      onConfirm={() => setEditing(false)}
    />
  );
  return (
    <>
      <Button onClick={() => setEditing(true)}>編集する</Button>
      {confirmFirst && confirm}
      <Dialog open={editing} onClose={() => setEditing(false)} title="ドキュメントを編集する">
        <Button onClick={() => setConfirming(true)}>削除する</Button>
        <Button onClick={() => setEditing(false)}>編集だけを閉じる</Button>
      </Dialog>
      {!confirmFirst && confirm}
    </>
  );
}

describe("重ねて開いたダイアログ", () => {
  const press = (name: string) => {
    const button = screen.getByRole("button", { name });
    act(() => button.focus());
    fireEvent.click(button);
  };

  it.each([
    ["下のダイアログの後ろ", false],
    ["下のダイアログの前", true],
  ])("確認を%sに置いて両方を同時に閉じても、後ろのスクロールを戻し、初めに開いた要素へフォーカスを戻す", (_, confirmFirst) => {
    render(<StackedExample confirmFirst={confirmFirst} />);
    press("編集する");
    press("削除する");
    expect(document.documentElement.style.overflow).toBe("hidden");
    press("完全に削除する");
    expect(document.querySelector("dialog[open]")).toBeNull();
    expect(document.documentElement.style.overflow).toBe("");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "編集する" }));
  });

  it("下のダイアログが先に閉じても、上が開いている間は後ろのスクロールを止めたままにし、上を閉じたら戻す", () => {
    render(<StackedExample />);
    press("編集する");
    press("削除する");
    fireEvent.click(screen.getByText("編集だけを閉じる"));
    expect(document.documentElement.style.overflow).toBe("hidden");
    press("キャンセル");
    expect(document.documentElement.style.overflow).toBe("");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "編集する" }));
  });
});
