import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { Textarea } from "./Textarea.js";
import { Field } from "../field/Field.js";

describe("Textarea", () => {
  it("文字を text-base にし、入力に合わせて伸ばして、最大の高さを超えたら中をスクロールする", () => {
    render(<Textarea aria-label="コメント" />);
    const { className } = screen.getByRole("textbox");
    expect(className).toContain("text-base");
    expect(className).toContain("field-sizing-content");
    expect(className).toContain("max-h-60");
    expect(className).toContain("resize-y");
  });

  it("field-sizing に対応しないブラウザのために、既定で3行にする", () => {
    render(<Textarea aria-label="コメント" />);
    expect(screen.getByRole("textbox").getAttribute("rows")).toBe("3");
  });

  it("rows を渡すと、その行数にする", () => {
    render(<Textarea aria-label="コメント" rows={5} />);
    expect(screen.getByRole("textbox").getAttribute("rows")).toBe("5");
  });

  it("Field と組み合わせると、ラベル、必須、エラーを結び付ける", () => {
    render(<Field id="comment" label="コメント" required error="1000文字以内で入力してください。"><Textarea /></Field>);
    const textarea = screen.getByLabelText(/コメント/);
    expect(textarea.tagName).toBe("TEXTAREA");
    expect(textarea).toHaveProperty("required", true);
    expect(textarea.getAttribute("aria-invalid")).toBe("true");
    expect(textarea.getAttribute("aria-describedby")).toBe("comment-error");
  });

  it("無効にすると、入力できない", () => {
    render(<Textarea aria-label="コメント" disabled />);
    expect(screen.getByRole("textbox")).toHaveProperty("disabled", true);
  });

  it("ref で textarea の要素を受け取れる", () => {
    const ref = createRef<HTMLTextAreaElement>();
    render(<Textarea ref={ref} aria-label="コメント" />);
    expect(ref.current).toBe(screen.getByRole("textbox"));
  });
});
