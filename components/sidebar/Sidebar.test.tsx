import { useState } from "react";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { NavLink } from "../nav-group/NavGroup.js";
import { Sidebar } from "./Sidebar.js";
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

function SidebarExample({ onClose }: { onClose?: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>メニューを開く</button>
      <Sidebar
        open={open}
        onClose={() => {
          setOpen(false);
          onClose?.();
        }}
      >
        <NavLink href="#/documents" current>ドキュメント</NavLink>
        <NavLink href="#/templates/manage" disabled description="管理者の権限が必要です。">テンプレートの管理</NavLink>
      </Sidebar>
    </>
  );
}

describe("Sidebar", () => {
  it("768px以上の区画を、名前つきの nav として畳まずに出す", () => {
    render(
      <Sidebar label="メインメニュー">
        <NavLink href="#/documents">ドキュメント</NavLink>
      </Sidebar>,
    );
    const nav = screen.getByRole("navigation", { name: "メインメニュー" });
    expect(nav.className).toContain("md:block");
    expect(nav.className).toContain("w-60");
    expect(within(nav).getByRole("link", { name: "ドキュメント" })).toBeTruthy();
  });

  it("open を渡さないときは、ドロワーを作らない（Header の nav に任せる）", () => {
    const { container } = render(
      <Sidebar>
        <NavLink href="#/documents">ドキュメント</NavLink>
      </Sidebar>,
    );
    expect(container.querySelector("dialog")).toBeNull();
  });

  it("Header の下に置くときは、上端を Header の高さだけ下げる", () => {
    render(
      <Sidebar belowHeader>
        <NavLink href="#/documents">ドキュメント</NavLink>
      </Sidebar>,
    );
    const nav = screen.getByRole("navigation", { name: "メニュー" });
    expect(nav.className).toContain("top-14");
    expect(nav.className).not.toContain("top-0");
  });

  it("sticky を false にすると、区画を画面に残さない", () => {
    render(
      <Sidebar sticky={false}>
        <NavLink href="#/documents">ドキュメント</NavLink>
      </Sidebar>,
    );
    const nav = screen.getByRole("navigation", { name: "メニュー" });
    expect(nav.className).not.toMatch(/\bsticky\b/);
    expect(nav.className).not.toContain("top-0");
    expect(nav.className).not.toContain("max-h-dvh");
    expect(nav.className).toContain("md:block");
  });

  it("sticky を省くと、区画を画面の上端に残す", () => {
    render(
      <Sidebar>
        <NavLink href="#/documents">ドキュメント</NavLink>
      </Sidebar>,
    );
    const nav = screen.getByRole("navigation", { name: "メニュー" });
    expect(nav.className).toMatch(/\bsticky\b/);
    expect(nav.className).toContain("top-0");
  });

  it("768px未満では、同じ項目を左から出すドロワーで開く", () => {
    mockMatchMedia(false);
    render(<SidebarExample />);
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "メニューを開く" }));
    const dialog = screen.getByRole("dialog", { name: "メニュー" });
    expect(within(dialog).getByRole("navigation", { name: "メニュー" })).toBeTruthy();
    expect(within(dialog).getByRole("link", { name: "ドキュメント" })).toBeTruthy();
  });

  it("ドロワーの項目を選んだら閉じる。押せない項目では閉じない", () => {
    mockMatchMedia(false);
    const onClose = vi.fn();
    render(<SidebarExample onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: "メニューを開く" }));
    const dialog = screen.getByRole("dialog", { name: "メニュー" });
    fireEvent.click(within(dialog).getByRole("link", { name: "テンプレートの管理" }));
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole("link", { name: "ドキュメント" }));
    expect(onClose).toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("ドロワーを開いたまま768px以上に広がったら閉じる", () => {
    const media = mockMatchMedia(false);
    render(<SidebarExample />);
    fireEvent.click(screen.getByRole("button", { name: "メニューを開く" }));
    expect(screen.getByRole("dialog", { name: "メニュー" })).toBeTruthy();
    act(() => media.widen());
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
