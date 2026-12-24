import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { SearchField, type SearchFieldSearchOn } from "./index.js";

// URLのクエリの代わりに、確定した語を外の状態で持つ
function DocumentSearch({ initial = "", searchOn, onChange }: { initial?: string; searchOn?: SearchFieldSearchOn; onChange?: (value: string) => void }) {
  const [q, setQ] = useState(initial);
  return (
    <form role="search">
      <SearchField
        aria-label="ドキュメントを検索"
        value={q}
        searchOn={searchOn}
        onChange={value => {
          setQ(value);
          onChange?.(value);
        }}
      />
      <button type="button" onClick={() => setQ("戻った語")}>
        戻る
      </button>
    </form>
  );
}

const input = () => screen.getByRole<HTMLInputElement>("searchbox", { name: "ドキュメントを検索" });
const clearButton = () => screen.queryByRole("button", { name: "検索語を消す" });

describe("SearchField", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("type=search の入力欄に名前を付け、虫眼鏡のアイコンを読み上げから外す", () => {
    render(<DocumentSearch />);
    expect(input().type).toBe("search");
    expect(input().getAttribute("enterkeyhint")).toBe("search");
    expect(screen.getByRole("search")).toBeTruthy();
    expect(document.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
  });

  it("既定では、入力が止まってから0.3秒待って、1回だけ知らせる", () => {
    const onChange = vi.fn();
    render(<DocumentSearch onChange={onChange} />);
    fireEvent.change(input(), { target: { value: "議" } });
    act(() => vi.advanceTimersByTime(200));
    fireEvent.change(input(), { target: { value: "議事録" } });
    act(() => vi.advanceTimersByTime(299));
    expect(onChange).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith("議事録");
  });

  it("入力のたびの形でも、Enter で待たずに知らせ、フォームを送信しない", () => {
    const onChange = vi.fn();
    const onSubmit = vi.fn();
    render(
      <form role="search" onSubmit={onSubmit}>
        <SearchField aria-label="ドキュメントを検索" value="" onChange={onChange} />
      </form>,
    );
    fireEvent.change(input(), { target: { value: "議事録" } });
    const event = fireEvent.keyDown(input(), { key: "Enter" });
    expect(event).toBe(false);
    expect(onChange).toHaveBeenCalledWith("議事録");
    act(() => vi.advanceTimersByTime(1000));
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("searchOn=enter のときは、入力では知らせず、Enter で知らせる", () => {
    const onChange = vi.fn();
    render(<DocumentSearch searchOn="enter" onChange={onChange} />);
    fireEvent.change(input(), { target: { value: "議事録" } });
    act(() => vi.advanceTimersByTime(1000));
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.keyDown(input(), { key: "Enter" });
    expect(onChange).toHaveBeenCalledWith("議事録");
  });

  it("確定した語と同じなら、Enter を押し直しても知らせない", () => {
    const onChange = vi.fn();
    render(<DocumentSearch searchOn="enter" initial="議事録" onChange={onChange} />);
    fireEvent.keyDown(input(), { key: "Enter" });
    expect(onChange).not.toHaveBeenCalled();
  });

  it("かな漢字の変換中は知らせず、変換を確定する Enter でも検索しない", () => {
    const onChange = vi.fn();
    render(<DocumentSearch onChange={onChange} />);
    fireEvent.compositionStart(input());
    fireEvent.change(input(), { target: { value: "ぎじろく" } });
    act(() => vi.advanceTimersByTime(1000));
    fireEvent.keyDown(input(), { key: "Enter", isComposing: true });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.change(input(), { target: { value: "議事録" } });
    fireEvent.compositionEnd(input());
    // Safari は、確定した Enter の keydown を compositionend の後に、keyCode 229 で送る
    fireEvent.keyDown(input(), { key: "Enter", keyCode: 229 });
    fireEvent.keyDown(input(), { key: "Escape", keyCode: 229 });
    expect(onChange).not.toHaveBeenCalled();
    expect(input().value).toBe("議事録");
    act(() => vi.advanceTimersByTime(300));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith("議事録");
  });

  it("入力があるときだけ消すボタンを出し、押すとすぐ空で知らせて、入力欄へフォーカスを戻す", () => {
    const onChange = vi.fn();
    render(<DocumentSearch searchOn="enter" onChange={onChange} />);
    expect(clearButton()).toBeNull();
    fireEvent.change(input(), { target: { value: "議事録" } });
    fireEvent.keyDown(input(), { key: "Enter" });
    fireEvent.click(clearButton()!);
    expect(input().value).toBe("");
    expect(onChange).toHaveBeenLastCalledWith("");
    expect(clearButton()).toBeNull();
    expect(document.activeElement).toBe(input());
  });

  it("消すボタンの見た目を枠の内側（32px）に収め、押せる範囲だけを見えない領域で44pxに広げる", () => {
    render(<DocumentSearch initial="議事録" />);
    const classes = clearButton()!.className.split(" ");
    expect(classes).toContain("size-8");
    expect(classes).toContain("after:-inset-1.5");
    expect(classes).not.toContain("-my-px");
    // 入力欄の高さは44pxのまま
    expect(input().parentElement!.className.split(" ")).toContain("min-h-11");
  });

  it("Escキーで入力を消す", () => {
    const onChange = vi.fn();
    render(<DocumentSearch initial="議事録" onChange={onChange} />);
    fireEvent.keyDown(input(), { key: "Escape" });
    expect(input().value).toBe("");
    expect(onChange).toHaveBeenCalledWith("");
  });

  it("外から値が変わったとき（戻るボタンなど）は、入力欄をその値にそろえる", () => {
    render(<DocumentSearch initial="議事録" />);
    fireEvent.click(screen.getByRole("button", { name: "戻る" }));
    expect(input().value).toBe("戻った語");
  });

  it("外から値が変わった後に、前に知らせた語をもう一度探すと、知らせる", () => {
    const onChange = vi.fn();
    render(<DocumentSearch searchOn="enter" initial="議事録" onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: "戻る" }));
    fireEvent.change(input(), { target: { value: "議事録" } });
    fireEvent.keyDown(input(), { key: "Enter" });
    expect(onChange).toHaveBeenCalledExactlyOnceWith("議事録");
  });

  it("押せないときは消すボタンを出さない", () => {
    render(<SearchField aria-label="ドキュメントを検索" value="議事録" onChange={() => {}} disabled />);
    expect(input().disabled).toBe(true);
    expect(clearButton()).toBeNull();
  });

  it("名前のない検索欄を描くと、開発時に1回だけ知らせる", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = render(<SearchField value="" onChange={() => {}} />);
    rerender(<SearchField value="議事録" onChange={() => {}} />);
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  it("待っている間に onChange が替わったら、新しい onChange で知らせる", () => {
    const before = vi.fn();
    const after = vi.fn();
    const { rerender } = render(<SearchField aria-label="ドキュメントを検索" value="" onChange={before} />);
    fireEvent.change(input(), { target: { value: "議事録" } });
    rerender(<SearchField aria-label="ドキュメントを検索" value="" onChange={after} />);
    act(() => vi.advanceTimersByTime(300));
    expect(before).not.toHaveBeenCalled();
    expect(after).toHaveBeenCalledWith("議事録");
  });

  it("待っている間に外から値が変わったら（戻るボタンなど）、前に打った語を知らせない", () => {
    const onChange = vi.fn();
    render(<DocumentSearch onChange={onChange} />);
    fireEvent.change(input(), { target: { value: "議事録" } });
    fireEvent.click(screen.getByRole("button", { name: "戻る" }));
    expect(input().value).toBe("戻った語");
    act(() => vi.advanceTimersByTime(1000));
    expect(onChange).not.toHaveBeenCalled();
    expect(input().value).toBe("戻った語");
  });

  it("消えた後に、待っている知らせを呼ばない", () => {
    const onChange = vi.fn();
    const { unmount } = render(<DocumentSearch onChange={onChange} />);
    fireEvent.change(input(), { target: { value: "議事録" } });
    unmount();
    act(() => vi.advanceTimersByTime(1000));
    expect(onChange).not.toHaveBeenCalled();
  });
});
