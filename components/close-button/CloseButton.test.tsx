import { fireEvent, render, screen } from "@testing-library/react";
import { CloseButton } from "./CloseButton.js";

describe("CloseButton", () => {
  it("省いたときは「閉じる」という名前の type=button のボタンになる", () => {
    render(<CloseButton />);
    const button = screen.getByRole("button", { name: "閉じる" });
    expect(button).toHaveProperty("type", "button");
  });

  it("aria-label を渡すと、名前を上書きする", () => {
    render(<CloseButton aria-label="通知を閉じる" />);
    expect(screen.getByRole("button", { name: "通知を閉じる" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "閉じる" })).toBeNull();
  });

  it("ghost の見た目で、押せる範囲を44px（size-11）にする", () => {
    render(<CloseButton />);
    const classes = screen.getByRole("button").className.split(" ");
    expect(classes).toContain("size-11");
    expect(classes).toContain("text-foreground");
    expect(classes).not.toContain("bg-secondary");
  });

  it("size=sm は見た目を32px（size-8）にし、::after で押せる範囲を44pxに広げる", () => {
    render(<CloseButton size="sm" />);
    const classes = screen.getByRole("button", { name: "閉じる" }).className.split(" ");
    expect(classes).toContain("size-8");
    expect(classes).toContain("after:-inset-1.5");
    expect(classes).not.toContain("size-11");
  });

  it("アイコンを読み上げから隠す", () => {
    render(<CloseButton />);
    const icon = screen.getByRole("button").querySelector("svg");
    expect(icon?.getAttribute("aria-hidden")).toBe("true");
    expect(icon?.getAttribute("class")).toContain("size-4");
  });

  it("onClick などの button の標準の属性を受け取る", () => {
    const onClick = vi.fn();
    render(<CloseButton onClick={onClick} />);
    fireEvent.click(screen.getByRole("button", { name: "閉じる" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("disabled のときは押しても onClick を呼ばない", () => {
    const onClick = vi.fn();
    render(<CloseButton disabled onClick={onClick} />);
    fireEvent.click(screen.getByRole("button", { name: "閉じる" }));
    expect(onClick).not.toHaveBeenCalled();
  });

  it("名前のないアイコンだけのボタンの警告を出さない", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<CloseButton />);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it.each(["md", "sm"] as const)("size=%s でも「閉じる」の名前で見つかり、Tab で止まり、押せる範囲を44pxにする", size => {
    const onClick = vi.fn();
    render(<CloseButton size={size} onClick={onClick} />);
    const button = screen.getByRole("button", { name: "閉じる" });
    button.focus();
    expect(document.activeElement).toBe(button);
    // md は見た目ごと44px、sm は ::after を6pxずつ広げて44px
    expect(button.className).toMatch(size === "md" ? /(^| )size-11( |$)/ : /size-8 .*after:-inset-1\.5/);
    // アイコンの大きさは、どちらの size でも同じにする
    expect(button.querySelector("svg")?.getAttribute("class")).toContain("size-4");
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("disabled と aria-label を一緒に渡しても、言い分けた名前のまま aria-disabled にし、フォーカスは止める", () => {
    const onClick = vi.fn();
    render(<CloseButton size="sm" aria-label="検索の文字を消す" disabled onClick={onClick} />);
    const button = screen.getByRole("button", { name: "検索の文字を消す" });
    // Button と同じく、disabled の属性ではなく aria-disabled にする
    expect(button.getAttribute("aria-disabled")).toBe("true");
    button.focus();
    expect(document.activeElement).toBe(button);
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });
});
