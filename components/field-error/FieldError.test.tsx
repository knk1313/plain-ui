import { render, screen } from "@testing-library/react";
import { FieldError } from "./FieldError.js";

describe("FieldError", () => {
  it("id を付けて、danger-text の文字で描く", () => {
    render(<FieldError id="title-error">255文字以内で入力してください。</FieldError>);
    const el = screen.getByText("255文字以内で入力してください。").closest("p")!;
    expect(el.id).toBe("title-error");
    expect(el.className).toContain("text-danger-text");
  });
});
