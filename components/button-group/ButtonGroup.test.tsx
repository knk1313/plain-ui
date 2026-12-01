import { act, fireEvent, render, screen } from "@testing-library/react";
import { installPopoverPolyfill, isPopoverOpen } from "../../test/popover.js";
import { Button } from "../button/Button.js";
import { LinkButton } from "../link-button/LinkButton.js";
import { Menu, MenuItem } from "../menu/Menu.js";
import { Tooltip } from "../tooltip/Tooltip.js";
import { ButtonGroup } from "./ButtonGroup.js";

installPopoverPolyfill();

afterEach(() => {
  vi.restoreAllMocks();
});

function renderGroup() {
  render(
    <ButtonGroup aria-label="ドキュメントの操作">
      <Button>共有する</Button>
      <Button>複製する</Button>
      <Menu label="その他">
        <MenuItem>タイトルを変更する</MenuItem>
        <MenuItem>フォルダに移動する</MenuItem>
      </Menu>
    </ButtonGroup>,
  );
  return screen.getByRole("group", { name: "ドキュメントの操作" });
}

describe("ButtonGroup", () => {
  it("role=group と aria-label の名前で、まとまりを伝える", () => {
    const group = renderGroup();
    expect(group.tagName).toBe("DIV");
    expect(group.querySelectorAll(":scope > button")).toHaveLength(3);
  });

  it("aria-labelledby で、見える見出しを名前にできる", () => {
    render(
      <>
        <h2 id="zoom">表示の倍率</h2>
        <ButtonGroup aria-labelledby="zoom">
          <Button>縮小する</Button>
          <Button>拡大する</Button>
        </ButtonGroup>
      </>,
    );
    expect(screen.getByRole("group", { name: "表示の倍率" })).toBeTruthy();
  });

  it("名前がないときは、描き直しても console.warn で1回だけ知らせる", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = render(
      <ButtonGroup>
        <Button>縮小する</Button>
        <Button>拡大する</Button>
      </ButtonGroup>,
    );
    rerender(
      <ButtonGroup>
        <Button>縮小する</Button>
        <Button>拡大する</Button>
      </ButtonGroup>,
    );
    expect(warn).toHaveBeenCalledOnce();
  });

  it("名前があるときは知らせない", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    renderGroup();
    expect(warn).not.toHaveBeenCalled();
  });

  it("中のボタンをそれぞれ Tab キーで止まる位置に残し、まとまり自体には止まらない", () => {
    const group = renderGroup();
    expect(group.hasAttribute("tabindex")).toBe(false);
    for (const button of screen.getAllByRole("button")) {
      expect(button.tabIndex).toBe(0);
    }
  });

  it("横は inline-flex、縦は flex-col で並べ、内側の角を丸めず、境目に線を1本だけ引く", () => {
    const { rerender } = render(
      <ButtonGroup aria-label="表示の倍率">
        <Button>縮小する</Button>
        <Button>拡大する</Button>
      </ButtonGroup>,
    );
    const horizontal = screen.getByRole("group").className;
    expect(horizontal).toContain("inline-flex");
    expect(horizontal).not.toContain("flex-col");
    expect(horizontal).toContain("[&>:is(button,a):not(:first-child)]:rounded-s-none");
    expect(horizontal).toContain("[&>:is(button,a):has(~:is(button,a))]:rounded-e-none");
    // 線は後ろのボタンの前の辺だけに付け、隣どうしで二重にしない
    expect(horizontal).toContain("[&>:is(button,a):not(:first-child)]:border-s");
    expect(horizontal).not.toContain("border-e");

    rerender(
      <ButtonGroup aria-label="表示の倍率" orientation="vertical">
        <Button>縮小する</Button>
        <Button>拡大する</Button>
      </ButtonGroup>,
    );
    const vertical = screen.getByRole("group").className;
    expect(vertical).toContain("flex-col");
    expect(vertical).toContain("[&>:is(button,a):not(:first-child)]:rounded-t-none");
    expect(vertical).toContain("[&>:is(button,a):has(~:is(button,a))]:rounded-b-none");
    expect(vertical).toContain("[&>:is(button,a):not(:first-child)]:border-t");
    expect(vertical).not.toContain("border-b");
  });

  it("Tooltip で包んだボタンと LinkButton も、ボタンとして数え、間の popover を数えない", () => {
    render(
      <ButtonGroup aria-label="ページの操作">
        <Tooltip content="前のページ">
          <Button size="icon" aria-label="前のページ">‹</Button>
        </Tooltip>
        <LinkButton href="/docs">一覧へ</LinkButton>
        <Tooltip content="次のページ">
          <Button size="icon" aria-label="次のページ">›</Button>
        </Tooltip>
      </ButtonGroup>,
    );
    const group = screen.getByRole("group");
    // ButtonGroup のクラスと同じセレクタで、どの要素に当たるかを確かめる
    const names = (selector: string) =>
      Array.from(group.querySelectorAll(":scope > " + selector), el => el.getAttribute("aria-label") ?? el.textContent);
    // 前の角を丸めず、前の辺に線を引くのは、先頭以外のボタン
    expect(names(":is(button,a):not(:first-child)")).toEqual(["一覧へ", "次のページ"]);
    // 後ろの角を丸めないのは、後ろにボタンが続くボタン（末尾のボタンの後ろのツールチップの span は数えない）
    expect(names(":is(button,a):has(~ :is(button,a))")).toEqual(["前のページ", "一覧へ"]);
    // ツールチップの span は、ボタンの隣に置かれる
    expect(group.querySelectorAll(':scope > [role="tooltip"]')).toHaveLength(2);
  });

  it("末尾の Menu を開いて Escape で閉じると、開いたボタンへフォーカスを戻す", () => {
    renderGroup();
    const trigger = screen.getByRole("button", { name: "その他" });
    act(() => {
      trigger.focus();
      fireEvent.click(trigger);
    });
    const menu = document.querySelector<HTMLElement>('[role="menu"]');
    expect(isPopoverOpen(menu)).toBe(true);
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "タイトルを変更する" }));
    act(() => {
      fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    });
    expect(isPopoverOpen(menu)).toBe(false);
    expect(document.activeElement).toBe(trigger);
  });
});
