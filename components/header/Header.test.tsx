import { fireEvent, render, screen } from "@testing-library/react";
import { Header } from "./Header.js";

describe("Header", () => {
  it("メニューのボタンで、ナビゲーションを開閉する", () => {
    render(<Header brand="Plain Docs" nav={<a href="/documents">ドキュメント</a>} />);
    const button = screen.getByRole("button", { name: "メニューを開く" });
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("link", { name: "ドキュメント" })).toBeNull();
    fireEvent.click(button);
    expect(screen.getByRole("button", { name: "メニューを閉じる" }).getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("link", { name: "ドキュメント" })).toBeTruthy();
  });

  it("ナビゲーションの項目を選んだら閉じる", () => {
    render(<Header brand="Plain Docs" nav={<a href="#/trash">ゴミ箱</a>} />);
    fireEvent.click(screen.getByRole("button", { name: "メニューを開く" }));
    fireEvent.click(screen.getByRole("link", { name: "ゴミ箱" }));
    expect(screen.getByRole("button", { name: "メニューを開く" }).getAttribute("aria-expanded")).toBe("false");
  });
});
