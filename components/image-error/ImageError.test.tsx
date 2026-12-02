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

  it("label を省くと「画像を生成できませんでした」を出し、ボタンの説明に結ぶ", () => {
    render(<ImageError message={message} onRetry={() => {}} />);
    const label = screen.getByText("画像を生成できませんでした");
    expect(screen.getByRole("button", { name: "もう一度生成する" }).getAttribute("aria-describedby")).toBe(label.id);
  });

  it("ボタンは type=button で、キーボードでフォーカスでき、フォームを送信しない", () => {
    const onSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    const onRetry = vi.fn();
    render(
      <form onSubmit={onSubmit}>
        <ImageError message={message} onRetry={onRetry} />
      </form>,
    );
    const button = screen.getByRole("button", { name: "もう一度生成する" });
    expect(button.getAttribute("type")).toBe("button");
    button.focus();
    expect(document.activeElement).toBe(button);
    fireEvent.click(button);
    expect(onRetry).toHaveBeenCalledOnce();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("並べて置いても、それぞれのボタンを、それぞれの失敗の文に結ぶ", () => {
    render(
      <>
        <ImageError label="1枚目の画像を生成できませんでした" message={message} onRetry={() => {}} />
        <ImageError label="2枚目の画像を生成できませんでした" message={message} onRetry={() => {}} />
      </>,
    );
    const [first, second] = screen.getAllByRole("button", { name: "もう一度生成する" });
    expect(document.getElementById(first!.getAttribute("aria-describedby")!)?.textContent).toBe("1枚目の画像を生成できませんでした");
    expect(document.getElementById(second!.getAttribute("aria-describedby")!)?.textContent).toBe("2枚目の画像を生成できませんでした");
  });
});
