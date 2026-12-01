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
});
