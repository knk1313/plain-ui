import { fireEvent, render, screen } from "@testing-library/react";
import { ErrorState } from "./ErrorState.js";

describe("ErrorState", () => {
  it("取得の失敗を伝え、もう一度読み込むボタンを置く", () => {
    const onRetry = vi.fn();
    render(<ErrorState onRetry={onRetry} />);
    expect(screen.getByRole("alert").textContent).toContain("読み込めませんでした。");
    fireEvent.click(screen.getByRole("button", { name: "もう一度読み込む" }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("省いたときは、時間をおいて読み込み直すように書く", () => {
    render(<ErrorState onRetry={() => {}} />);
    expect(screen.getByText("読み込めませんでした。時間をおいてもう一度読み込んでください。")).toBeTruthy();
  });

  it("message を渡すと、既定の文に替えてその状況の文を出す", () => {
    render(<ErrorState message="通知を読み込めませんでした。" onRetry={() => {}} />);
    expect(screen.getByText("通知を読み込めませんでした。")).toBeTruthy();
    expect(screen.queryByText(/時間をおいて/)).toBeNull();
  });

  it("alert の中に、状況の文とボタンを両方入れ、出したときに一緒に読み上げる", () => {
    render(<ErrorState message="通知を読み込めませんでした。" onRetry={() => {}} />);
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toContain("通知を読み込めませんでした。");
    expect(alert.contains(screen.getByRole("button", { name: "もう一度読み込む" }))).toBe(true);
  });

  it("ボタンは type=button の button で、キーボードでフォーカスでき、フォームを送信しない", () => {
    const onSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    const onRetry = vi.fn();
    render(
      <form onSubmit={onSubmit}>
        <ErrorState onRetry={onRetry} />
      </form>,
    );
    const button = screen.getByRole("button", { name: "もう一度読み込む" });
    expect(button.getAttribute("type")).toBe("button");
    button.focus();
    expect(document.activeElement).toBe(button);
    fireEvent.click(button);
    expect(onRetry).toHaveBeenCalledOnce();
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
