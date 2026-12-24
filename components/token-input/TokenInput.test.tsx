import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { Field } from "../field/Field.js";
import { TokenInput } from "./index.js";

const validateEmail = (text: string) =>
  /^[^\s@]+@[^\s@]+$/.test(text) ? undefined : "メールアドレスの形で入力してください（例：name@example.com）。";

// 共有する相手のメールアドレスを、外の状態で持つ。エラーは Field に出す
function ShareTo({ initial = [], onChange, required }: { initial?: string[]; onChange?: (values: string[]) => void; required?: boolean }) {
  const [emails, setEmails] = useState(initial);
  const [error, setError] = useState<string>();
  return (
    <form onSubmit={event => event.preventDefault()}>
      <Field id="share-to" label="共有する相手" required={required} error={error}>
        <TokenInput
          type="email"
          value={emails}
          onChange={values => {
            onChange?.(values);
            setEmails(values);
          }}
          listLabel="入れたメールアドレス"
          removeLabel={value => `「${value}」を外す`}
          validate={validateEmail}
          onErrorChange={setError}
        />
      </Field>
      <button type="button">次の項目</button>
    </form>
  );
}

const input = () => screen.getByRole<HTMLInputElement>("textbox", { name: /^共有する相手/ });
const chips = () => screen.queryAllByRole("listitem").map(item => item.textContent);
const removeButton = (value: string) => screen.getByRole("button", { name: `「${value}」を外す` });
const type = (text: string) => fireEvent.change(input(), { target: { value: text } });

describe("TokenInput", () => {
  it("ラベルで名前の付いた入力欄の前に、名前の付いたチップの並びを置く", () => {
    render(<ShareTo initial={["a@example.com"]} />);
    expect(input().type).toBe("email");
    const list = screen.getByRole("list", { name: "入れたメールアドレス" });
    expect(list.compareDocumentPosition(input()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(chips()).toEqual(["a@example.com"]);
  });

  it("Enter キーで入力中の文字を値にし、フォームを送信しない", () => {
    const onChange = vi.fn();
    render(<ShareTo onChange={onChange} />);
    type("a@example.com");
    const event = fireEvent.keyDown(input(), { key: "Enter" });
    expect(event).toBe(false);
    expect(onChange).toHaveBeenLastCalledWith(["a@example.com"]);
    expect(chips()).toEqual(["a@example.com"]);
    expect(input().value).toBe("");
    expect(screen.getByRole("status").textContent).toBe("「a@example.com」を入れました");
  });

  it("入力欄が空のときの Enter キーは止めない（ネイティブのまま送信させる）", () => {
    render(<ShareTo />);
    expect(fireEvent.keyDown(input(), { key: "Enter" })).toBe(true);
  });

  it("かな漢字の変換を確定する Enter キーでは、値にしない", () => {
    const onChange = vi.fn();
    render(<ShareTo onChange={onChange} />);
    type("a@example.com");
    fireEvent.keyDown(input(), { key: "Enter", isComposing: true });
    // Safari は、確定した Enter の keydown を compositionend の後に、keyCode 229 で送る
    fireEvent.keyDown(input(), { key: "Enter", keyCode: 229 });
    expect(onChange).not.toHaveBeenCalled();
  });

  it("カンマと読点で区切り、区切りより後ろの文字は入力欄に残す", () => {
    render(<ShareTo />);
    type("a@example.com,");
    expect(chips()).toEqual(["a@example.com"]);
    expect(input().value).toBe("");
    type("b@example.com、c");
    expect(chips()).toEqual(["a@example.com", "b@example.com"]);
    expect(input().value).toBe("c");
  });

  it("変換中の読点では区切らず、確定したときに区切る", () => {
    render(<ShareTo />);
    fireEvent.compositionStart(input());
    type("a@example.com、");
    expect(chips()).toEqual([]);
    fireEvent.compositionEnd(input());
    expect(chips()).toEqual(["a@example.com"]);
  });

  it("readOnly のときは、Backspace キー、貼り付け、チップのどれでも値を変えない", () => {
    const onChange = vi.fn();
    render(<TokenInput aria-label="タグ" readOnly value={["見積もり"]} onChange={onChange} listLabel="付けたタグ" removeLabel={value => `「${value}」を外す`} />);
    const field = screen.getByRole("textbox", { name: "タグ" });
    expect(field).toHaveProperty("readOnly", true);
    fireEvent.keyDown(field, { key: "Backspace" });
    fireEvent.paste(field, { clipboardData: { getData: () => "請求, 契約" } });
    expect(onChange).not.toHaveBeenCalled();
    expect(chips()).toEqual(["見積もり"]);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("貼り付けた文字を、区切りの文字と改行で分けてすべて値にする", () => {
    render(<ShareTo />);
    fireEvent.paste(input(), { clipboardData: { getData: () => "a@example.com, b@example.com\nc@example.com" } });
    expect(chips()).toEqual(["a@example.com", "b@example.com", "c@example.com"]);
    expect(screen.getByRole("status").textContent).toBe("3件を入れました");
  });

  it("同じ値は2つ入れない", () => {
    render(<ShareTo initial={["a@example.com"]} />);
    type("a@example.com");
    fireEvent.keyDown(input(), { key: "Enter" });
    expect(chips()).toEqual(["a@example.com"]);
    expect(input().value).toBe("");
  });

  it("確かめて通らない値は、入力欄に残し、Field にエラーを出させる。直したらすぐに消す", () => {
    render(<ShareTo />);
    type("name@");
    fireEvent.keyDown(input(), { key: "Enter" });
    expect(chips()).toEqual([]);
    expect(input().value).toBe("name@");
    expect(input().getAttribute("aria-invalid")).toBe("true");
    expect(document.getElementById("share-to-error")?.textContent).toContain("メールアドレスの形で");
    type("name@example.com");
    expect(input().getAttribute("aria-invalid")).toBeNull();
    expect(chips()).toEqual([]);
  });

  it("入力中は、エラーの出ていない値を確かめない", () => {
    render(<ShareTo />);
    type("n");
    expect(input().getAttribute("aria-invalid")).toBeNull();
  });

  it("入力欄から離れたら、入力中の文字を値にする（通らなければエラーを出す）", () => {
    render(<ShareTo />);
    type("a@example.com");
    fireEvent.blur(input());
    expect(chips()).toEqual(["a@example.com"]);
    type("name@");
    fireEvent.blur(input());
    expect(input().getAttribute("aria-invalid")).toBe("true");
  });

  it("貼り付けた値のうち、通らない値だけを入力欄に残す", () => {
    render(<ShareTo />);
    fireEvent.paste(input(), { clipboardData: { getData: () => "a@example.com,name@" } });
    expect(chips()).toEqual(["a@example.com"]);
    expect(input().value).toBe("name@");
    expect(input().getAttribute("aria-invalid")).toBe("true");
  });

  it("空の入力欄の Backspace キーで、直前の値を外し、フォーカスは入力欄に残す", () => {
    render(<ShareTo initial={["a@example.com", "b@example.com"]} />);
    input().focus();
    fireEvent.keyDown(input(), { key: "Backspace" });
    expect(chips()).toEqual(["a@example.com"]);
    expect(document.activeElement).toBe(input());
    expect(screen.getByRole("status").textContent).toBe("「b@example.com」を外しました");
  });

  it("文字があるときの Backspace キーでは、値を外さない", () => {
    render(<ShareTo initial={["a@example.com"]} />);
    type("b");
    expect(fireEvent.keyDown(input(), { key: "Backspace" })).toBe(true);
    expect(chips()).toEqual(["a@example.com"]);
  });

  it("空の入力欄の左矢印キーで末尾のチップへ移り、末尾のチップの右矢印キーで入力欄へ戻る", () => {
    render(<ShareTo initial={["a@example.com", "b@example.com"]} />);
    input().focus();
    fireEvent.keyDown(input(), { key: "ArrowLeft" });
    expect(document.activeElement).toBe(removeButton("b@example.com"));
    expect(removeButton("b@example.com").tabIndex).toBe(0);
    fireEvent.keyDown(removeButton("b@example.com"), { key: "ArrowLeft" });
    expect(document.activeElement).toBe(removeButton("a@example.com"));
    fireEvent.keyDown(removeButton("a@example.com"), { key: "ArrowRight" });
    expect(document.activeElement).toBe(removeButton("b@example.com"));
    fireEvent.keyDown(removeButton("b@example.com"), { key: "ArrowRight" });
    expect(document.activeElement).toBe(input());
  });

  it("文字があるときの左矢印キーは、カーソルの移動に任せる", () => {
    render(<ShareTo initial={["a@example.com"]} />);
    type("b");
    input().focus();
    expect(fireEvent.keyDown(input(), { key: "ArrowLeft" })).toBe(true);
    expect(document.activeElement).toBe(input());
  });

  it("チップで最後の値を外したら、入力欄へフォーカスを戻す", () => {
    render(<ShareTo initial={["a@example.com"]} />);
    removeButton("a@example.com").focus();
    fireEvent.keyDown(removeButton("a@example.com"), { key: "Delete" });
    expect(screen.queryByRole("list")).toBeNull();
    expect(document.activeElement).toBe(input());
  });

  it("必須のとき、値が1つもない間だけ入力欄を required にする", () => {
    render(<ShareTo required />);
    expect(input().required).toBe(true);
    type("a@example.com");
    fireEvent.keyDown(input(), { key: "Enter" });
    expect(input().required).toBe(false);
    expect(input().getAttribute("aria-required")).toBe("true");
  });

  it("押せないときは、入力欄を disabled にし、外すボタンを出さない", () => {
    render(
      <TokenInput
        aria-label="タグ"
        disabled
        value={["見積もり"]}
        onChange={() => {}}
        listLabel="付けたタグ"
        removeLabel={value => `「${value}」を外す`}
      />,
    );
    expect(screen.getByRole("textbox", { name: "タグ" })).toHaveProperty("disabled", true);
    expect(screen.queryByRole("button")).toBeNull();
  });
});
