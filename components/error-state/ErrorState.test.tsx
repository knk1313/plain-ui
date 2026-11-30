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
});
