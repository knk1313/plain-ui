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
});
