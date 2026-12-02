import { fireEvent, render, screen } from "@testing-library/react";
import { Chip } from "./Chip.js";

describe("Chip", () => {
  it("onRemove を渡さないときは、文字だけを出し、ボタンを置かない", () => {
    render(<Chip>タグ：見積もり</Chip>);
    expect(screen.getByText("タグ：見積もり")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("外すボタンは、removeLabel を名前にした type=button のボタンになる", () => {
    render(<Chip onRemove={() => {}} removeLabel="「状態：共有中」の絞り込みを外す">状態：共有中</Chip>);
    const button = screen.getByRole("button", { name: "「状態：共有中」の絞り込みを外す" });
    expect(button).toHaveProperty("type", "button");
  });

  it("外すボタンを押すと onRemove を呼ぶ", () => {
    const onRemove = vi.fn();
    render(<Chip onRemove={onRemove} removeLabel="「状態：共有中」の絞り込みを外す">状態：共有中</Chip>);
    fireEvent.click(screen.getByRole("button"));
    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it("キーボードの Enter と Space で押せる（ネイティブの button を使う）", () => {
    render(<Chip onRemove={() => {}} removeLabel="「状態：共有中」の絞り込みを外す">状態：共有中</Chip>);
    const button = screen.getByRole("button");
    expect(button.tagName).toBe("BUTTON");
    expect(button.tabIndex).toBe(0);
  });

  it("removeTabIndex を渡すと外すボタンの tabIndex にし、省くとふつうのボタンのまま Tabキーで止まる", () => {
    const { rerender } = render(<Chip onRemove={() => {}} removeLabel="「状態：共有中」の絞り込みを外す" removeTabIndex={-1}>状態：共有中</Chip>);
    expect(screen.getByRole("button").tabIndex).toBe(-1);
    rerender(<Chip onRemove={() => {}} removeLabel="「状態：共有中」の絞り込みを外す">状態：共有中</Chip>);
    expect(screen.getByRole("button").tabIndex).toBe(0);
    expect(screen.getByRole("button").hasAttribute("tabindex")).toBe(false);
  });

  it("外すボタンのアイコンを読み上げから隠す", () => {
    render(<Chip onRemove={() => {}} removeLabel="「状態：共有中」の絞り込みを外す">状態：共有中</Chip>);
    const icon = screen.getByRole("button").querySelector("svg");
    expect(icon?.getAttribute("aria-hidden")).toBe("true");
  });

  it("外すボタンは見た目を24pxにし、押せる範囲を見えない ::after で44pxに広げる", () => {
    render(<Chip onRemove={() => {}} removeLabel="「状態：共有中」の絞り込みを外す">状態：共有中</Chip>);
    const classes = screen.getByRole("button").className.split(" ");
    expect(classes).toContain("size-6");
    expect(classes).toContain("relative");
    expect(classes).toContain("after:absolute");
    expect(classes).toContain("after:-inset-2.5");
  });

  it("チップは rounded-md、外すボタンは1段小さい rounded-sm にする", () => {
    render(<Chip onRemove={() => {}} removeLabel="「状態：共有中」の絞り込みを外す">状態：共有中</Chip>);
    const button = screen.getByRole("button");
    expect(button.className.split(" ")).toContain("rounded-sm");
    expect(button.parentElement?.className.split(" ")).toContain("rounded-md");
  });

  it("span の標準の属性を受け取る", () => {
    render(<Chip data-testid="chip" title="状態：共有中">状態：共有中</Chip>);
    expect(screen.getByTestId("chip").getAttribute("title")).toBe("状態：共有中");
  });

  it("長い文字は折り返さず末尾を省き、外すボタンの名前には省かない文字を渡せる", () => {
    const label = "「担当者：デザインチームのレビュー担当の全員」の絞り込みを外す";
    render(
      <Chip onRemove={() => {}} removeLabel={label}>
        担当者：デザインチームのレビュー担当の全員
      </Chip>,
    );
    const text = screen.getByText("担当者：デザインチームのレビュー担当の全員");
    const classes = text.className.split(" ");
    expect(classes).toContain("whitespace-nowrap");
    expect(classes).toContain("text-ellipsis");
    // チップは親の幅を超えない
    expect(text.parentElement?.className.split(" ")).toContain("max-w-full");
    expect(screen.getByRole("button", { name: label })).toBeTruthy();
  });

  it("どちらの形でも、チップ自体は役割もフォーカスも持たず、外すボタンだけが Tab で止まる", () => {
    const { container, rerender } = render(<Chip>タグ：見積もり</Chip>);
    const chip = container.firstElementChild!;
    expect(chip.hasAttribute("role")).toBe(false);
    expect(chip.hasAttribute("tabindex")).toBe(false);
    rerender(<Chip onRemove={() => {}} removeLabel="「タグ：見積もり」を外す">タグ：見積もり</Chip>);
    const button = screen.getByRole("button", { name: "「タグ：見積もり」を外す" });
    button.focus();
    expect(document.activeElement).toBe(button);
    expect(button.className).toContain("focus-visible:ring-2");
  });
});
