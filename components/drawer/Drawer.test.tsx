import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { Button } from "../button/Button.js";
import { ConfirmDialog } from "../dialog/ConfirmDialog.js";
import { Drawer, type DrawerProps } from "./Drawer.js";
import { installDialogPolyfill } from "../../test/dialog.js";

beforeAll(installDialogPolyfill);

function DrawerExample({ side }: { side?: DrawerProps["side"] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>メニューを開く</Button>
      <Drawer open={open} onClose={() => setOpen(false)} title="メニュー" side={side}>
        <a href="#documents">ドキュメント</a>
      </Drawer>
    </>
  );
}

function open() {
  const trigger = screen.getByRole("button", { name: "メニューを開く" });
  trigger.focus();
  fireEvent.click(trigger);
  return trigger;
}

describe("Drawer", () => {
  it("見出しの名前を持つ dialog の役割で開き、開いている間は後ろのスクロールを止める", () => {
    render(<DrawerExample />);
    expect(screen.queryByRole("dialog")).toBeNull();
    open();
    const dialog = screen.getByRole("dialog", { name: "メニュー" });
    expect(dialog.tagName).toBe("DIALOG");
    expect(screen.getByRole("heading", { level: 2, name: "メニュー" })).toBeTruthy();
    expect(document.documentElement.style.overflow).toBe("hidden");
  });

  it("閉じるボタンで閉じ、開いた要素へフォーカスを戻し、スクロールを戻す", () => {
    render(<DrawerExample />);
    const trigger = open();
    const close = screen.getByRole("button", { name: "閉じる" });
    close.focus();
    fireEvent.click(close);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);
    expect(document.documentElement.style.overflow).toBe("");
  });

  it("Escキーで閉じ、開いた要素へフォーカスを戻す", () => {
    render(<DrawerExample />);
    const trigger = open();
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("暗幕を押すと閉じる", () => {
    render(<DrawerExample />);
    open();
    const dialog = screen.getByRole("dialog");
    fireEvent.pointerDown(dialog);
    fireEvent.click(dialog);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("中で押し始めて暗幕の上で離しても閉じない", () => {
    render(<DrawerExample />);
    open();
    const dialog = screen.getByRole("dialog");
    fireEvent.pointerDown(screen.getByRole("link", { name: "ドキュメント" }));
    fireEvent.click(dialog);
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("省いたときは右の端に、left を渡すと左の端に寄せる。z-index は付けない", () => {
    const { unmount } = render(<DrawerExample />);
    open();
    let classes = screen.getByRole("dialog").className.split(" ");
    expect(classes).toContain("ml-auto");
    expect(classes).toContain("starting:translate-x-full");
    expect(classes.some(c => c.startsWith("z-"))).toBe(false);
    unmount();

    render(<DrawerExample side="left" />);
    open();
    classes = screen.getByRole("dialog").className.split(" ");
    expect(classes).toContain("mr-auto");
    expect(classes).toContain("starting:-translate-x-full");
  });

  it("動きは位置だけを動かし、動きを減らす設定では止める", () => {
    render(<DrawerExample />);
    open();
    const classes = screen.getByRole("dialog").className.split(" ");
    expect(classes).toContain("transition-transform");
    expect(classes).toContain("duration-200");
    expect(classes).toContain("motion-reduce:transition-none");
  });

  it("left を渡しても、見出しの名前を持つ dialog で開き、Escキーで閉じて、開いた要素へフォーカスを戻す", () => {
    render(<DrawerExample side="left" />);
    const trigger = open();
    expect(screen.getByRole("dialog", { name: "メニュー" })).toBeTruthy();
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("閉じた後にもう一度開け、開いている間だけ後ろのスクロールを止める", () => {
    render(<DrawerExample />);
    open();
    // 開いている間は止め、閉じたら戻し、開き直したらまた止める
    expect(document.documentElement.style.overflow).toBe("hidden");
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(document.documentElement.style.overflow).toBe("");
    open();
    expect(screen.getByRole("dialog", { name: "メニュー" })).toBeTruthy();
    expect(document.documentElement.style.overflow).toBe("hidden");
  });
  describe("中身がはみ出したとき", () => {
    // jsdom はレイアウトを計算しないので、枠の高さと中身の高さを決めて測らせる
    function mockHeights(scrollHeight: number, clientHeight: number) {
      const scroll = vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(scrollHeight);
      const client = vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(clientHeight);
      return () => {
        scroll.mockRestore();
        client.mockRestore();
      };
    }

    it("はみ出したときだけ、名前つきの region にして Tab で止まれるようにする", () => {
      const restore = mockHeights(2000, 600);
      try {
        render(<DrawerExample />);
        open();
        const region = screen.getByRole("region", { name: "メニューの内容" });
        expect(region.tabIndex).toBe(0);
        expect(region.textContent).toContain("ドキュメント");
      } finally {
        restore();
      }
    });

    it("収まっているときは、region にせず、Tab の止まる所を増やさない", () => {
      const restore = mockHeights(300, 600);
      try {
        render(<DrawerExample />);
        open();
        expect(screen.queryByRole("region")).toBeNull();
        expect(screen.getByRole("link", { name: "ドキュメント" }).parentElement?.parentElement?.hasAttribute("tabindex")).toBe(false);
      } finally {
        restore();
      }
    });
  });

  it("中に置いた確認のダイアログをキャンセルしても、ドロワーは開いたままにし、中のボタンへフォーカスを戻す", () => {
    function DeleteExample({ onClose }: { onClose: () => void }) {
      const [confirming, setConfirming] = useState(false);
      return (
        <Drawer open onClose={onClose} title="メニュー">
          <Button onClick={() => setConfirming(true)}>会話を削除する</Button>
          <ConfirmDialog
            open={confirming}
            onClose={() => setConfirming(false)}
            title="この会話を削除しますか？"
            description="元に戻せません。"
            confirmLabel="削除する"
            confirmVariant="danger"
            onConfirm={() => {}}
          />
        </Drawer>
      );
    }
    const onClose = vi.fn();
    render(<DeleteExample onClose={onClose} />);
    const trigger = screen.getByRole("button", { name: "会話を削除する" });
    trigger.focus();
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole("button", { name: "キャンセル" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(onClose).not.toHaveBeenCalled();
    expect((screen.getByRole("dialog") as HTMLDialogElement).open).toBe(true);
    expect(document.activeElement).toBe(trigger);
  });
});
