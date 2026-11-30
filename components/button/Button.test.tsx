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

  it("muted は text-foreground を付けず、text-muted-foreground だけで描く", () => {
    render(<Button variant="muted">更新日</Button>);
    const classes = screen.getByRole("button").className.split(" ");
    expect(classes).toContain("text-muted-foreground");
    expect(classes).not.toContain("text-foreground");
  });

  it("どの大きさでも、押せる範囲を44px以上にする", () => {
    for (const size of ["sm", "md", "lg", "icon"] as const) {
      const { unmount } = render(<Button size={size} aria-label="閉じる">閉じる</Button>);
      // sm は見た目を32px（h-8）にし、::after を上下に6pxずつ広げて44pxにする
      expect(screen.getByRole("button").className).toMatch(/min-h-11|min-h-12|size-11|h-8 .*after:-inset-y-1\.5/);
      unmount();
    }
  });

  it("文字を text-trim の span で包む", () => {
    render(<Button>追加する</Button>);
    expect(screen.getByText("追加する").className).toBe("text-trim");
  });

  it("sm は md より見た目を小さくする", () => {
    render(<><Button size="sm">小さい</Button><Button size="md">ふつう</Button></>);
    expect(screen.getByRole("button", { name: "小さい" }).className).toContain("h-8");
    expect(screen.getByRole("button", { name: "ふつう" }).className).toContain("min-h-11");
  });
});
