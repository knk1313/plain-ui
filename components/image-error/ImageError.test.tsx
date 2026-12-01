import { fireEvent, render, screen } from "@testing-library/react";
import { ImageError } from "./ImageError.js";

const message = "混み合っているため、生成できませんでした。少し待ってから、もう一度生成してください。";

describe("ImageError", () => {
  it("失敗した旨と理由を role=\"alert\" の領域に入れ、1回だけ読ませる", () => {
    render(<ImageError message={message} onRetry={() => {}} />);
    const alerts = screen.getAllByRole("alert");
    expect(alerts).toHaveLength(1);
    expect(alerts[0].textContent).toBe(`画像を生成できませんでした${message}`);
  });

  it("ボタンは読み上げの領域の外に置き、押すと onRetry を呼ぶ", () => {
    const onRetry = vi.fn();
    render(<ImageError message={message} onRetry={onRetry} />);
    const button = screen.getByRole("button", { name: "もう一度生成する" });
    expect(screen.getByRole("alert").contains(button)).toBe(false);
    fireEvent.click(button);
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("ボタンは、失敗した旨の文を説明に結び、どの画像のやり直しかを伝える", () => {
    render(<ImageError label="2枚目の画像を生成できませんでした" message={message} onRetry={() => {}} />);
    const button = screen.getByRole("button", { name: "もう一度生成する" });
    expect(button.getAttribute("aria-describedby")).toBe(screen.getByText("2枚目の画像を生成できませんでした").id);
  });

  it("色だけでなく、アイコンでも失敗を示す。アイコンは読み上げから外す", () => {
    const { container } = render(<ImageError message={message} onRetry={() => {}} />);
    const icon = container.querySelector("svg")!;
    expect(icon.getAttribute("aria-hidden")).toBe("true");
    expect(icon.getAttribute("class")).toContain("text-danger-icon");
  });

  it("ImageLoader と同じく Skeleton の面を敷き、大きさは className で受け取る", () => {
    const { container } = render(<ImageError message={message} onRetry={() => {}} className="aspect-square w-64" />);
    expect(container.firstElementChild!.className).toContain("aspect-square");
    expect(container.querySelector(".bg-muted[aria-hidden='true']")).not.toBeNull();
    expect(screen.queryByRole("progressbar")).toBeNull();
  });
});
