import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { Input } from "./Input.js";

describe("Input", () => {
  it("文字を text-base にし、押せる範囲を44px以上にする", () => {
    render(<Input aria-label="タイトル" />);
    const { className } = screen.getByRole("textbox");
    expect(className).toContain("text-base");
    expect(className).toContain("min-h-11");
  });

  it("ref で input の要素を受け取れる", () => {
    const ref = createRef<HTMLInputElement>();
    render(<Input ref={ref} aria-label="タイトル" />);
    expect(ref.current).toBe(screen.getByRole("textbox"));
  });
});
