import { useState } from "react";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { Button } from "../button/Button.js";
import { SettingsModal, SettingsSection } from "./SettingsModal.js";
import { installDialogPolyfill } from "../../test/dialog.js";

beforeAll(installDialogPolyfill);

// URLのクエリの代わりに、選んだ項目を外の状態で持つ
function SettingsExample({
  initial = "profile",
  onChange,
  save,
  onClose,
}: {
  initial?: string;
  onChange?: (value: string) => void;
  save?: () => Promise<unknown>;
  onClose?: () => void;
}) {
  const [open, setOpen] = useState(false);
  // 開いたときの値と違う間は、保存していない変更がある
  const [name, setName] = useState("");
  const [section, setSection] = useState(initial);
  const [pending, setPending] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>設定を開く</Button>
      <SettingsModal
        open={open}
        onClose={() => {
          onClose?.();
          setOpen(false);
        }}
        title="設定"
        value={section}
        onChange={value => {
          setSection(value);
          onChange?.(value);
        }}
        pending={pending}
        dirty={name !== ""}
      >
        <SettingsSection value="profile" label="プロフィール">
          <input aria-label="表示名" value={name} onChange={event => setName(event.target.value)} />
          <Button
            onClick={async () => {
              setPending(true);
              try {
                await save?.();
              } finally {
                setPending(false);
              }
            }}
          >
            保存する
          </Button>
        </SettingsSection>
        <SettingsSection value="notifications" label="通知">通知の設定</SettingsSection>
        <SettingsSection value="appearance" label="表示">表示の設定</SettingsSection>
      </SettingsModal>
    </>
  );
}

function open() {
  const trigger = screen.getByRole("button", { name: "設定を開く" });
  trigger.focus();
  fireEvent.click(trigger);
  return trigger;
}

const tab = (name: string) => screen.getByRole("tab", { name });
const backButton = () => screen.getByRole("button", { name: "設定の一覧に戻る" });

// 768px未満のときの「設定の一覧に戻る」の見え方を、描いた大きさで決める（jsdom は配置を計算しないので、ここで差し替える）
function showBackButton(shown: boolean) {
  const button = backButton();
  button.getClientRects = () => (shown ? ([{}] as unknown as DOMRectList) : ([] as unknown as DOMRectList));
}

describe("SettingsModal", () => {
  it("見出しの名前を持つ dialog で開き、項目の一覧を縦の tablist にして、項目と内容を aria-controls と aria-labelledby で結ぶ", () => {
    render(<SettingsExample />);
    open();
    expect(screen.getByRole("dialog", { name: "設定" }).tagName).toBe("DIALOG");
    expect(screen.getByRole("heading", { level: 2, name: "設定" })).toBeTruthy();
    const list = screen.getByRole("tablist", { name: "設定" });
    expect(list.getAttribute("aria-orientation")).toBe("vertical");
    expect(screen.getAllByRole("tab").map(t => t.textContent)).toEqual(["プロフィール", "通知", "表示"]);
    const panel = screen.getByRole("tabpanel", { name: "プロフィール" });
    expect(tab("プロフィール").getAttribute("aria-controls")).toBe(panel.id);
    expect(tab("プロフィール").getAttribute("aria-selected")).toBe("true");
    // 選んでいない項目の内容も、aria-controls の先として要素を残し、中身は描かない
    const hidden = document.getElementById(tab("通知").getAttribute("aria-controls")!)!;
    expect(hidden.hidden).toBe(true);
    expect(hidden.textContent).toBe("");
  });

  it("Tabキーで止まるのは選んでいる項目だけにし、開いた直後のフォーカスがその項目に移るように、一覧を閉じるボタンより前に置く", () => {
    render(<SettingsExample initial="notifications" />);
    open();
    expect(screen.getAllByRole("tab").map(t => t.tabIndex)).toEqual([-1, 0, -1]);
    const dialog = screen.getByRole("dialog");
    // showModal() は、中の最初のフォーカスできる要素へフォーカスを移す（jsdom では移らないので、並びで確かめる）
    const focusables = [...dialog.querySelectorAll<HTMLElement>("button, [tabindex]")].filter(el => el.tabIndex >= 0);
    expect(focusables[0]).toBe(tab("通知"));
    expect(focusables.at(-1)).toBe(screen.getByRole("button", { name: "閉じる" }));
  });

  it("上下の矢印キーで隣の項目へ移ってすぐ選び、端では反対の端へ回る。Home・Endで最初と最後へ移る", () => {
    const onChange = vi.fn();
    render(<SettingsExample onChange={onChange} />);
    open();
    tab("プロフィール").focus();
    fireEvent.keyDown(tab("プロフィール"), { key: "ArrowDown" });
    expect(document.activeElement).toBe(tab("通知"));
    expect(tab("通知").getAttribute("aria-selected")).toBe("true");
    expect(screen.getByRole("tabpanel").textContent).toBe("通知の設定");
    fireEvent.keyDown(tab("通知"), { key: "End" });
    expect(document.activeElement).toBe(tab("表示"));
    fireEvent.keyDown(tab("表示"), { key: "ArrowDown" });
    expect(document.activeElement).toBe(tab("プロフィール"));
    fireEvent.keyDown(tab("プロフィール"), { key: "ArrowUp" });
    expect(document.activeElement).toBe(tab("表示"));
    fireEvent.keyDown(tab("表示"), { key: "Home" });
    expect(document.activeElement).toBe(tab("プロフィール"));
    expect(onChange.mock.calls.map(([value]) => value)).toEqual(["notifications", "appearance", "profile", "appearance", "profile"]);
    // 左右の矢印キーでは移らない（縦の並び）
    fireEvent.keyDown(tab("プロフィール"), { key: "ArrowRight" });
    expect(document.activeElement).toBe(tab("プロフィール"));
  });

  it("768px以上では、項目を押しても一覧を隠さず、フォーカスを押した項目に残す", () => {
    render(<SettingsExample />);
    open();
    showBackButton(false);
    tab("通知").focus();
    fireEvent.click(tab("通知"));
    expect(screen.getByRole("tabpanel", { name: "通知" }).textContent).toBe("通知の設定");
    expect(document.activeElement).toBe(tab("通知"));
  });

  it("768px未満では、項目を押すと内容へ切り替えて「設定の一覧に戻る」へフォーカスを移し、戻ると一覧の選んだ項目へフォーカスを戻す", () => {
    render(<SettingsExample />);
    open();
    const list = screen.getByRole("tablist");
    const content = screen.getByRole("tabpanel").parentElement!;
    // 一覧を見せている間は、内容の側を768px未満で隠す
    expect(list.className).toMatch(/(^|\s)block(\s|$)/);
    expect(content.className).toMatch(/(^|\s)hidden(\s|$)/);

    showBackButton(true);
    fireEvent.click(tab("通知"));
    expect(list.className).toMatch(/(^|\s)hidden(\s|$)/);
    expect(content.className).toMatch(/(^|\s)block(\s|$)/);
    expect(document.activeElement).toBe(backButton());
    // 一覧が隠れている間は、内容の上に項目の名前を出す
    expect(screen.getByRole("heading", { level: 3, name: "通知" })).toBeTruthy();

    fireEvent.click(backButton());
    expect(list.className).toMatch(/(^|\s)block(\s|$)/);
    expect(document.activeElement).toBe(tab("通知"));
  });

  it("768px未満で、矢印キーで移っただけでは内容へ切り替えない", () => {
    render(<SettingsExample />);
    open();
    showBackButton(true);
    tab("プロフィール").focus();
    fireEvent.keyDown(tab("プロフィール"), { key: "ArrowDown" });
    expect(screen.getByRole("tablist").className).toMatch(/(^|\s)block(\s|$)/);
    expect(document.activeElement).toBe(tab("通知"));
  });

  it("別の項目を選んだら、前の項目でスクロールした位置を残さず、内容を先頭から見せる。同じ項目の中の操作では動かさない", () => {
    render(<SettingsExample />);
    open();
    const content = screen.getByRole("tabpanel", { name: "プロフィール" }).parentElement!;
    expect(content.className).toContain("overflow-y-auto");
    content.scrollTop = 320;
    fireEvent.change(screen.getByRole("textbox", { name: "表示名" }), { target: { value: "山田" } });
    expect(content.scrollTop).toBe(320);
    fireEvent.click(tab("通知"));
    expect(content.scrollTop).toBe(0);
    // 矢印キーで移ったときも同じ
    content.scrollTop = 320;
    fireEvent.keyDown(tab("通知"), { key: "ArrowDown" });
    expect(tab("表示").getAttribute("aria-selected")).toBe("true");
    expect(content.scrollTop).toBe(0);
  });

  it("開き直すと、768px未満では一覧から見せる", () => {
    render(<SettingsExample />);
    open();
    showBackButton(true);
    fireEvent.click(tab("通知"));
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    open();
    expect(screen.getByRole("tablist").className).toMatch(/(^|\s)block(\s|$)/);
    // 選んだ項目は使う側が持つので、開き直しても残る
    expect(tab("通知").getAttribute("aria-selected")).toBe("true");
  });

  it("閉じるボタン（×）、Escキー、暗幕で閉じ、開いた要素へフォーカスを戻す", () => {
    render(<SettingsExample />);
    let trigger = open();
    fireEvent.click(screen.getByRole("button", { name: "閉じる" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);

    trigger = open();
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);

    open();
    const dialog = screen.getByRole("dialog");
    fireEvent.pointerDown(dialog);
    fireEvent.click(dialog);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("保存中（pending）は、Escキー、暗幕、閉じるボタン（×）のどれでも閉じない。× は押せなくするがフォーカスを保つ", async () => {
    let finish = () => {};
    render(<SettingsExample save={() => new Promise<void>(resolve => (finish = resolve))} />);
    open();
    fireEvent.click(screen.getByRole("button", { name: "保存する" }));
    const dialog = screen.getByRole("dialog");
    const close = screen.getByRole("button", { name: "閉じる" });
    expect(close.getAttribute("aria-disabled")).toBe("true");
    close.focus();
    fireEvent.click(close);
    expect(document.activeElement).toBe(close);
    fireEvent.keyDown(dialog, { key: "Escape" });
    fireEvent.pointerDown(dialog);
    fireEvent.click(dialog);
    expect((dialog as HTMLDialogElement).open).toBe(true);

    // 保存が終わったら、× で閉じられる
    await act(async () => finish());
    expect(close.hasAttribute("aria-disabled")).toBe(false);
    fireEvent.click(close);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it.each([
    ["Escキー", () => fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" })],
    ["暗幕", () => {
      const dialog = screen.getByRole("dialog");
      fireEvent.pointerDown(dialog);
      fireEvent.click(dialog);
    }],
    ["閉じるボタン（×）", () => fireEvent.click(screen.getByRole("button", { name: "閉じる" }))],
  ])("保存していない変更（dirty）があるときは、%sで閉じずに、Dialog と同じ確認を重ねて出す", (_, attemptClose) => {
    const onClose = vi.fn();
    render(<SettingsExample onClose={onClose} />);
    open();
    fireEvent.change(screen.getByRole("textbox", { name: "表示名" }), { target: { value: "山田" } });
    const dialog = screen.getByRole("dialog") as HTMLDialogElement;
    attemptClose();
    expect(onClose).not.toHaveBeenCalled();
    expect(dialog.open).toBe(true);
    const confirm = screen.getByRole("alertdialog", { name: "保存していない変更を破棄しますか？" });
    expect(screen.getByText("閉じると、入力した内容は元に戻せません。")).toBeTruthy();
    expect(document.activeElement).toBe(within(confirm).getByRole("button", { name: "キャンセル" }));
  });

  it("確認でキャンセルすると留まり、変更を破棄すると両方を閉じて、開いた要素へフォーカスを戻す", () => {
    const onClose = vi.fn();
    render(<SettingsExample onClose={onClose} />);
    const trigger = open();
    fireEvent.change(screen.getByRole("textbox", { name: "表示名" }), { target: { value: "山田" } });
    const close = screen.getByRole("button", { name: "閉じる" });
    close.focus();
    fireEvent.click(close);
    fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "キャンセル" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(document.activeElement).toBe(close);
    expect((screen.getByRole("textbox", { name: "表示名" }) as HTMLInputElement).value).toBe("山田");

    fireEvent.click(close);
    fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "変更を破棄する" }));
    expect(onClose).toHaveBeenCalledOnce();
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("value がどの項目にも当たらないときは、開発時に知らせる", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<SettingsExample initial="missing" />);
    open();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('value="missing"'));
    warn.mockRestore();
  });
});
