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
