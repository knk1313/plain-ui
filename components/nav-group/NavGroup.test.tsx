import { fireEvent, render, screen } from "@testing-library/react";
import { NavGroup, NavLink } from "./NavGroup.js";

describe("NavGroup", () => {
  it("グループの名前はリンクにせず、開閉だけに使う", () => {
    render(
      <NavGroup label="設定">
        <NavLink href="/settings/workspace">ワークスペース</NavLink>
      </NavGroup>,
    );
    const button = screen.getByRole("button", { name: "設定" });
    expect(screen.queryByRole("link")).toBeNull();
    fireEvent.click(button);
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("link", { name: "ワークスペース" })).toBeTruthy();
  });
});

describe("NavLink", () => {
  it("今いる画面の項目は、aria-current と文字の太さでも示す", () => {
    render(<NavLink href="/documents" current>ドキュメント</NavLink>);
    const link = screen.getByRole("link");
    expect(link.getAttribute("aria-current")).toBe("page");
    expect(link.className).toContain("font-semibold");
  });
});
