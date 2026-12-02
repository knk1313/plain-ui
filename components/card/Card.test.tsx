import { render, screen } from "@testing-library/react";
import { Card } from "./Card.js";

describe("Card", () => {
  it("枠線と card の面で描き、影は付けない", () => {
    render(<Card>中身</Card>);
    const { className } = screen.getByText("中身");
    expect(className).toContain("bg-card");
    expect(className).not.toContain("shadow");
  });

  it("境目を枠線で示す", () => {
    render(<Card>中身</Card>);
    expect(screen.getByText("中身").className.split(" ")).toContain("border");
  });

  it("役割を持たない面にし、渡した role と aria-* で読み上げ方を決められる", () => {
    render(
      <>
        <Card>ただの面</Card>
        <Card role="region" aria-label="共有している相手">
          開発チーム
        </Card>
      </>,
    );
    // 既定では role を付けず、まとまりの名前は中の見出しで伝える
    expect(screen.getByText("ただの面").hasAttribute("role")).toBe(false);
    expect(screen.getByRole("region", { name: "共有している相手" }).textContent).toBe("開発チーム");
  });

  it("className は既定の見た目に足し、外側の配置を変える", () => {
    render(<Card className="max-w-md">中身</Card>);
    const classes = screen.getByText("中身").className.split(" ");
    expect(classes).toContain("max-w-md");
    expect(classes).toContain("bg-card");
  });
});
