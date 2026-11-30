import { render, screen } from "@testing-library/react";
import { Button } from "./Button.js";

describe("Button", () => {
  it("省いたときは secondary の type=button になる", () => {
    render(<Button>保存する</Button>);
    const button = screen.getByRole("button", { name: "保存する" });
    expect(button).toHaveProperty("type", "button");
    expect(button.className).toContain("bg-secondary");
  });

  it("danger は secondary の面に danger-text の文字で描く", () => {
    render(<Button variant="danger">削除する</Button>);
    const { className } = screen.getByRole("button");
    expect(className).toContain("bg-secondary");
    expect(className).toContain("text-danger-text");
  });

  it("どの大きさでも、押せる範囲を44px以上にする", () => {
    for (const size of ["sm", "md", "lg", "icon"] as const) {
      const { unmount } = render(<Button size={size} aria-label="閉じる">閉じる</Button>);
      expect(screen.getByRole("button").className).toMatch(/min-h-11|min-h-12|size-11/);
      unmount();
    }
  });

  it("文字を text-trim の span で包む", () => {
    render(<Button>追加する</Button>);
    expect(screen.getByText("追加する").className).toBe("text-trim");
  });
});
