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

describe("NavLink の押せない項目", () => {
  it("href を外し、role=link と aria-disabled を付け、フォーカスは止める", () => {
    render(
      <NavLink href="/templates/manage" disabled>
        テンプレートの管理
      </NavLink>,
    );
    const link = screen.getByRole("link", { name: "テンプレートの管理" });
    expect(link.hasAttribute("href")).toBe(false);
    expect(link.getAttribute("role")).toBe("link");
    expect(link.getAttribute("aria-disabled")).toBe("true");
    expect(link.getAttribute("tabindex")).toBe("0");
    link.focus();
    expect(document.activeElement).toBe(link);
  });

  it("押しても onClick を呼ばず、移動しない", () => {
    const onClick = vi.fn();
    render(
      <NavLink href="/templates/manage" disabled onClick={onClick}>
        テンプレートの管理
      </NavLink>,
    );
    const link = screen.getByRole("link", { name: "テンプレートの管理" });
    const event = new MouseEvent("click", { bubbles: true, cancelable: true });
    link.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("description を項目の下に出し、aria-describedby で結ぶ。名前には混ぜない", () => {
    render(
      <NavLink href="/templates/manage" disabled description="管理者の権限が必要です。">
        テンプレートの管理
      </NavLink>,
    );
    const link = screen.getByRole("link", { name: "テンプレートの管理" });
    const description = document.getElementById(link.getAttribute("aria-describedby")!);
    expect(description?.textContent).toBe("管理者の権限が必要です。");
    expect(link.contains(description)).toBe(true);
  });

  it("押せる項目は href を持ち、onClick を呼ぶ", () => {
    // jsdom は画面の移動を持たないので、移動だけを止める
    const onClick = vi.fn((event: React.MouseEvent) => event.preventDefault());
    render(<NavLink href="/documents" onClick={onClick}>ドキュメント</NavLink>);
    const link = screen.getByRole("link", { name: "ドキュメント" });
    expect(link.getAttribute("href")).toBe("/documents");
    expect(link.hasAttribute("aria-disabled")).toBe(false);
    fireEvent.click(link);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
