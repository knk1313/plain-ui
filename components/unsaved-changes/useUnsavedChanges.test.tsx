import { useState } from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { installDialogPolyfill } from "../../test/dialog.js";
import { useUnsavedChanges } from "./useUnsavedChanges.js";

beforeAll(installDialogPolyfill);

// 入力欄と、移る前に confirmLeave を呼ぶボタンを持つ編集の画面
function EditExample({ leave = () => {}, stay }: { leave?: () => void; stay?: () => void }) {
  const [value, setValue] = useState("");
  const { confirmLeave, confirmDialog } = useUnsavedChanges(value !== "");
  return (
    <>
      <input aria-label="タイトル" value={value} onChange={event => setValue(event.target.value)} />
      <button type="button" onClick={() => confirmLeave(leave, stay)}>一覧に戻る</button>
      {confirmDialog}
    </>
  );
}

function edit() {
  fireEvent.change(screen.getByRole("textbox", { name: "タイトル" }), { target: { value: "週次の定例" } });
}

// beforeunload を送り、ブラウザの確認を出すことになったか（preventDefault されたか）を返す
function unload() {
  const event = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(event);
  return event.defaultPrevented;
}

describe("useUnsavedChanges", () => {
  it("変更がある間だけ beforeunload でブラウザの確認を出し、変更がなくなったら外す", () => {
    render(<EditExample />);
    expect(unload()).toBe(false);
    edit();
    expect(unload()).toBe(true);
    fireEvent.change(screen.getByRole("textbox", { name: "タイトル" }), { target: { value: "" } });
    expect(unload()).toBe(false);
  });

  it("閉じた画面では beforeunload を外す", () => {
    const { unmount } = render(<EditExample />);
    edit();
    unmount();
    expect(unload()).toBe(false);
  });

  it("変更がないときは、確認を出さずにすぐ移る", () => {
    const leave = vi.fn();
    render(<EditExample leave={leave} />);
    fireEvent.click(screen.getByRole("button", { name: "一覧に戻る" }));
    expect(leave).toHaveBeenCalledOnce();
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("変更があるときは、決まった文言の確認を出し、キャンセルのボタンにフォーカスを置く。キャンセルで stay を呼び、留まる", () => {
    const leave = vi.fn();
    const stay = vi.fn();
    render(<EditExample leave={leave} stay={stay} />);
    edit();
    const button = screen.getByRole("button", { name: "一覧に戻る" });
    button.focus();
    fireEvent.click(button);
    const confirm = screen.getByRole("alertdialog", { name: "保存していない変更を破棄しますか？" });
    expect(within(confirm).getByText("移動すると、入力した内容は元に戻せません。")).toBeTruthy();
    expect(document.activeElement).toBe(within(confirm).getByRole("button", { name: "キャンセル" }));
    fireEvent.click(within(confirm).getByRole("button", { name: "キャンセル" }));
    expect(stay).toHaveBeenCalledOnce();
    expect(leave).not.toHaveBeenCalled();
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(document.activeElement).toBe(button);
    expect(unload()).toBe(true);
  });

  it("Escキーで確認を閉じても、留まる", () => {
    const leave = vi.fn();
    const stay = vi.fn();
    render(<EditExample leave={leave} stay={stay} />);
    edit();
    fireEvent.click(screen.getByRole("button", { name: "一覧に戻る" }));
    fireEvent.keyDown(screen.getByRole("alertdialog"), { key: "Escape" });
    expect(stay).toHaveBeenCalledOnce();
    expect(leave).not.toHaveBeenCalled();
  });

  it("変更を破棄すると leave を呼び、stay は呼ばない。その後の移動では、ブラウザの確認を重ねて出さない", () => {
    const leave = vi.fn();
    const stay = vi.fn();
    render(<EditExample leave={leave} stay={stay} />);
    edit();
    fireEvent.click(screen.getByRole("button", { name: "一覧に戻る" }));
    fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "変更を破棄する" }));
    expect(leave).toHaveBeenCalledOnce();
    expect(stay).not.toHaveBeenCalled();
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(unload()).toBe(false);
  });
});
