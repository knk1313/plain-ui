import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { NavLink } from "../nav-group/NavGroup.js";
import { Header } from "./Header.js";
import { installDialogPolyfill } from "../../test/dialog.js";

beforeAll(installDialogPolyfill);

// 画面の幅の条件（matchMedia）の代わり。wide のときに 768px 以上として答える
function mockMatchMedia(wide: boolean) {
  const listeners = new Set<() => void>();
  const query = {
    get matches() {
      return wide;
    },
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
  };
  vi.stubGlobal("matchMedia", () => query);
  return {
    widen() {
      wide = true;
      listeners.forEach(listener => listener());
    },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

const nav = (
  <>
    <NavLink href="#/documents" current>ドキュメント</NavLink>
    <NavLink href="#/templates/manage" disabled description="管理者の権限が必要です。">テンプレートの管理</NavLink>
    <NavLink href="#/trash">ゴミ箱</NavLink>
  </>
);

describe("Header", () => {
  it("メニューのボタンで、ナビゲーションを左から出すドロワーで開く", () => {
    mockMatchMedia(false);
    render(<Header brand="Plain Docs" nav={nav} />);
    const button = screen.getByRole("button", { name: "メニューを開く" });
    expect(button.getAttribute("aria-haspopup")).toBe("dialog");
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(button);
    const dialog = screen.getByRole("dialog", { name: "メニュー" });
    expect(within(dialog).getByRole("navigation", { name: "メニュー" })).toBeTruthy();
    expect(within(dialog).getByRole("link", { name: "ドキュメント" })).toBeTruthy();
  });

  it("navLabel を、ドロワーの見出しと nav の名前にする", () => {
    mockMatchMedia(false);
    render(<Header brand="Plain Docs" nav={nav} navLabel="メインメニュー" />);
    fireEvent.click(screen.getByRole("button", { name: "メニューを開く" }));
    const dialog = screen.getByRole("dialog", { name: "メインメニュー" });
    expect(within(dialog).getByRole("navigation", { name: "メインメニュー" })).toBeTruthy();
  });

  it("ナビゲーションの項目を選んだら閉じる。押せない項目では閉じない", () => {
    mockMatchMedia(false);
    render(<Header brand="Plain Docs" nav={nav} />);
    fireEvent.click(screen.getByRole("button", { name: "メニューを開く" }));
    const dialog = screen.getByRole("dialog", { name: "メニュー" });
    fireEvent.click(within(dialog).getByRole("link", { name: "テンプレートの管理" }));
    expect(screen.getByRole("dialog", { name: "メニュー" })).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("link", { name: "ゴミ箱" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("ドロワーを開いたまま768px以上に広がったら閉じる", () => {
    const media = mockMatchMedia(false);
    render(<Header brand="Plain Docs" nav={nav} />);
    fireEvent.click(screen.getByRole("button", { name: "メニューを開く" }));
    expect(screen.getByRole("dialog", { name: "メニュー" })).toBeTruthy();
    act(() => media.widen());
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
