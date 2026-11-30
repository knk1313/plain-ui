import { render, screen } from "@testing-library/react";
import { Field } from "./Field.js";
import { Input } from "../input/Input.js";

describe("Field", () => {
  it("ラベルと入力欄を結び付ける", () => {
    render(<Field id="title" label="タイトル"><Input /></Field>);
    expect(screen.getByLabelText("タイトル")).toBeTruthy();
  });

  it("エラーを入力欄の aria-describedby から指し、aria-invalid を付ける", () => {
    render(<Field id="title" label="タイトル" error="255文字以内で入力してください。"><Input /></Field>);
    const input = screen.getByRole("textbox");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-describedby")).toBe("title-error");
    expect(document.getElementById("title-error")!.textContent).toBe("255文字以内で入力してください。");
  });

  it("エラーがないときも、読み上げの領域を置いておく", () => {
    render(<Field id="title" label="タイトル"><Input /></Field>);
    expect(document.querySelector("[aria-live='polite']")).toBeTruthy();
    expect(document.getElementById("title-error")).toBeNull();
    expect(screen.getByRole("textbox").hasAttribute("aria-describedby")).toBe(false);
  });

  it("補足の説明を、入力欄、エラー、補足の説明の順に置き、エラー、補足の順に aria-describedby で指す", () => {
    render(
      <Field id="title" label="タイトル" error="タイトルを入力してください。" description="255文字以内で入力してください。">
        <Input />
      </Field>,
    );
    const input = screen.getByRole("textbox");
    expect(input.getAttribute("aria-describedby")).toBe("title-error title-description");
    const error = document.getElementById("title-error")!;
    const description = document.getElementById("title-description")!;
    expect(description.textContent).toBe("255文字以内で入力してください。");
    expect(input.compareDocumentPosition(error) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(error.compareDocumentPosition(description) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("エラーを消しても、補足の説明の id は残す", () => {
    const { rerender } = render(<Field id="title" label="タイトル" error="タイトルを入力してください。" description="255文字以内で入力してください。"><Input /></Field>);
    rerender(<Field id="title" label="タイトル" description="255文字以内で入力してください。"><Input /></Field>);
    const input = screen.getByRole("textbox");
    expect(input.getAttribute("aria-describedby")).toBe("title-description");
    expect(input.hasAttribute("aria-invalid")).toBe(false);
  });

  it("入力欄に直に付けた aria-describedby の後ろに、エラーと補足の id を足す", () => {
    render(<Field id="title" label="タイトル" error="タイトルを入力してください。" description="補足"><Input aria-describedby="title-hint" /></Field>);
    expect(screen.getByRole("textbox").getAttribute("aria-describedby")).toBe("title-hint title-error title-description");
  });

  it("必須の項目は、入力欄にも required を付ける", () => {
    render(<Field id="title" label="タイトル" required><Input /></Field>);
    expect(screen.getByRole("textbox")).toHaveProperty("required", true);
  });

  it("入力欄に直に付けた required と aria-invalid を消さない", () => {
    render(<Field id="title" label="タイトル"><Input required aria-invalid /></Field>);
    const input = screen.getByRole("textbox");
    expect(input).toHaveProperty("required", true);
    expect(input.getAttribute("aria-invalid")).toBe("true");
  });
});
