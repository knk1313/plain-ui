import { act, fireEvent, render, screen } from "@testing-library/react";
import { installPopoverPolyfill, isPopoverOpen } from "../../test/popover.js";
import { Button } from "../button/Button.js";
import { Field } from "../field/Field.js";
import { Input } from "../input/Input.js";
import { Menu, MenuItem } from "../menu/Menu.js";
import { Radio, RadioGroup } from "../radio/Radio.js";
import { Popover } from "./Popover.js";

installPopoverPolyfill();

afterEach(() => {
  vi.unstubAllGlobals();
});

function renderFilter() {
  render(
    <>
      <Popover label="絞り込む">
        <p>条件に合うドキュメントだけを出します。</p>
        <Field id="owner" label="作成者"><Input /></Field>
        <Button>適用する</Button>
      </Popover>
      <input aria-label="外の入力欄" />
    </>,
  );
  return screen.getByRole("button", { name: "絞り込む" });
}

function popover() {
  return document.querySelector<HTMLElement>("[popover]")!;
}

function open(button: HTMLElement) {
  act(() => {
    button.focus();
    fireEvent.click(button);
  });
}

describe("Popover", () => {
  it("開くボタンに aria-expanded と aria-controls を付け、ポップオーバーと結ぶ", () => {
    const button = renderFilter();
    const el = popover();
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(button.getAttribute("aria-controls")).toBe(el.id);
    expect(button.getAttribute("popovertarget")).toBe(el.id);
    expect(el.getAttribute("popover")).toBe("auto");
    expect(el.getAttribute("role")).toBe("dialog");
    // ポップオーバーの名前は、開くボタンの中の label の文字だけにする（badge を含めない）
    const labelId = el.getAttribute("aria-labelledby")!;
    expect(button.contains(document.getElementById(labelId))).toBe(true);
    expect(document.getElementById(labelId)?.textContent).toBe("絞り込む");
  });

  it("開いたら aria-expanded を true にし、中の最初の入力欄へフォーカスを移す", () => {
    const button = renderFilter();
    open(button);
    expect(isPopoverOpen(popover())).toBe(true);
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("dialog", { name: "絞り込む" })).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "作成者" }));
  });

  it("最初の入力欄がラジオボタンなら、同じグループの選んでいるものへフォーカスを移す", () => {
    render(
      <Popover label="モデル：標準">
        <RadioGroup legend="モデル" name="model" defaultValue="standard">
          <Radio value="fast">速い</Radio>
          <Radio value="standard">標準</Radio>
        </RadioGroup>
      </Popover>,
    );
    open(screen.getByRole("button", { name: "モデル：標準" }));
    expect(document.activeElement).toBe(screen.getByRole("radio", { name: "標準" }));
  });

  it("入力欄がなければ最初のフォーカスできる要素へ、それもなければ開いたボタンに残す", () => {
    render(
      <>
        <Popover label="共有">
          <p>リンクを知っている人が見られます。</p>
          <Button>リンクをコピーする</Button>
        </Popover>
        <Popover label="ヘルプ">
          <p>タグはドキュメントを分ける目印です。</p>
        </Popover>
      </>,
    );
    open(screen.getByRole("button", { name: "共有" }));
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "リンクをコピーする" }));
    const help = screen.getByRole("button", { name: "ヘルプ" });
    open(help);
    expect(document.activeElement).toBe(help);
  });

  it("Esc キーで閉じて、開いたボタンへフォーカスを戻す", () => {
    const button = renderFilter();
    open(button);
    act(() => {
      fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    });
    expect(isPopoverOpen(popover())).toBe(false);
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(button);
  });

  it("変換中の Esc キーでは閉じない", () => {
    open(renderFilter());
    act(() => {
      fireEvent.keyDown(document.activeElement!, { key: "Escape", isComposing: true });
      // Safari は、変換を取り消した Esc の keydown を compositionend の後に、keyCode 229 で送る
      fireEvent.keyDown(document.activeElement!, { key: "Escape", keyCode: 229 });
    });
    expect(isPopoverOpen(popover())).toBe(true);
  });

  it("Tab キーで外へ出ても閉じない", () => {
    open(renderFilter());
    const outside = screen.getByRole("textbox", { name: "外の入力欄" });
    act(() => {
      fireEvent.keyDown(document.activeElement!, { key: "Tab" });
      fireEvent.blur(document.activeElement!);
      outside.focus();
    });
    expect(isPopoverOpen(popover())).toBe(true);
    expect(document.activeElement).toBe(outside);
  });

  it("外の何もない所を押して閉じたら、開いたボタンへフォーカスを戻す", () => {
    const button = renderFilter();
    open(button);
    // 外を押すと、閉じる前にフォーカスが外れる（light dismiss は代わりの実装にないので、hidePopover で代える）
    act(() => {
      (document.activeElement as HTMLElement).blur();
      popover().hidePopover();
    });
    expect(isPopoverOpen(popover())).toBe(false);
    expect(document.activeElement).toBe(button);
  });

  it("外の入力欄を押して閉じたら、フォーカスはその入力欄に残す", () => {
    open(renderFilter());
    const outside = screen.getByRole("textbox", { name: "外の入力欄" });
    act(() => {
      outside.focus();
      popover().hidePopover();
    });
    expect(isPopoverOpen(popover())).toBe(false);
    expect(document.activeElement).toBe(outside);
  });

  it("中のメニューを Esc キーで閉じたときは、ポップオーバーを閉じない", () => {
    render(
      <Popover label="表示の設定">
        <Menu label="並べ替え">
          <MenuItem>名前の順</MenuItem>
          <MenuItem>更新日の順</MenuItem>
        </Menu>
      </Popover>,
    );
    open(screen.getByRole("button", { name: "表示の設定" }));
    const menuButton = screen.getByRole("button", { name: "並べ替え" });
    open(menuButton);
    act(() => {
      fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    });
    expect(isPopoverOpen(document.querySelector<HTMLElement>('[role="menu"]'))).toBe(false);
    expect(isPopoverOpen(document.querySelector<HTMLElement>('[role="dialog"]'))).toBe(true);
    expect(document.activeElement).toBe(menuButton);
  });

  it("anchor positioning に対応していなければ、開いたボタンの真下に置く", () => {
    vi.stubGlobal("CSS", { supports: () => false });
    const button = renderFilter();
    button.getBoundingClientRect = () => ({ top: 10, bottom: 54, left: 20, right: 140, width: 120, height: 44, x: 20, y: 10, toJSON: () => ({}) });
    open(button);
    expect(popover().style.top).toBe("54px");
    expect(popover().style.left).toBe("20px");
  });

  it("anchor positioning に対応していれば、位置を計算しない", () => {
    vi.stubGlobal("CSS", { supports: () => true });
    open(renderFilter());
    expect(popover().style.top).toBe("");
    expect(popover().className).toContain("[position-area:block-end_span-inline-end]");
  });

  it("開くボタンの文字を text-trim で包む", () => {
    renderFilter();
    expect(screen.getByText("絞り込む").className).toBe("text-trim");
  });

  it("badge を開くボタンの名前の後ろに出し、ポップオーバーの名前には含めない", () => {
    render(
      <Popover label="通知" badge={<span>3件</span>}>
        <p>通知の一覧</p>
      </Popover>,
    );
    const button = screen.getByRole("button", { name: "通知3件" });
    open(button);
    expect(screen.getByRole("dialog", { name: "通知" })).toBeTruthy();
  });

  it("children に関数を渡すと、閉じる関数を受け取り、呼ぶと閉じて開いたボタンへフォーカスを戻す", () => {
    render(
      <Popover label="共有">
        {close => <Button onClick={close}>リンクをコピーする</Button>}
      </Popover>,
    );
    const button = screen.getByRole("button", { name: "共有" });
    open(button);
    const copy = screen.getByRole("button", { name: "リンクをコピーする" });
    expect(document.activeElement).toBe(copy);
    act(() => {
      fireEvent.click(copy);
    });
    expect(isPopoverOpen(popover())).toBe(false);
    expect(document.activeElement).toBe(button);
  });

  it("size を省くと w-80 にし、lg では w-96 にして、768px 未満で幅いっぱいに広げる", () => {
    render(
      <>
        <Popover label="絞り込む"><p>条件</p></Popover>
        <Popover label="通知" size="lg"><p>通知の一覧</p></Popover>
      </>,
    );
    const [md, lg] = Array.from(document.querySelectorAll<HTMLElement>("[popover]")).map(el => el.className.split(" "));
    expect(md).toContain("w-80");
    expect(md.some(name => name.startsWith("max-md:"))).toBe(false);
    expect(lg).toContain("w-96");
    expect(lg).toContain("max-md:w-auto");
    expect(lg).toContain("max-md:left-0!");
    expect(lg).toContain("max-md:right-0!");
    expect(lg).toContain("max-md:justify-self-stretch");
    expect(lg).toContain("max-md:[position-area:block-end_span-all]");
  });
});
