import { fireEvent, render, screen } from "@testing-library/react";
import { EmptyState } from "./EmptyState.js";

describe("EmptyState", () => {
  it("状況の文と、次の操作のボタンを組で置く", () => {
    const onAction = vi.fn();
    render(<EmptyState message="まだドキュメントがありません。" actionLabel="ドキュメントを作成する" onAction={onAction} />);
    expect(screen.getByText("まだドキュメントがありません。")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "ドキュメントを作成する" }));
    expect(onAction).toHaveBeenCalledOnce();
  });

  it("次の操作がないときは、文だけを出し、ボタンを置かない", () => {
    render(<EmptyState message="まだ通知はありません。" />);
    expect(screen.getByText("まだ通知はありません。")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("actionLabel だけ、onAction だけを渡したときは、押しても何も起きないボタンを出さない", () => {
    const { unmount } = render(<EmptyState message="まだドキュメントがありません。" actionLabel="ドキュメントを作成する" />);
    expect(screen.queryByRole("button")).toBeNull();
    unmount();
    render(<EmptyState message="まだドキュメントがありません。" onAction={() => {}} />);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("取得の失敗ではないので、alert で割り込んで読み上げない", () => {
    render(<EmptyState message="まだドキュメントがありません。" actionLabel="ドキュメントを作成する" onAction={() => {}} />);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("次の操作のボタンは type=button の button で、キーボードでフォーカスできる", () => {
    render(<EmptyState message="まだドキュメントがありません。" actionLabel="ドキュメントを作成する" onAction={() => {}} />);
    const button = screen.getByRole("button", { name: "ドキュメントを作成する" });
    expect(button.getAttribute("type")).toBe("button");
    button.focus();
    expect(document.activeElement).toBe(button);
  });
});
