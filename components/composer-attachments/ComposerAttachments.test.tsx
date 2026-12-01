import { act, fireEvent, render, screen } from "@testing-library/react";
import { useRef, useState } from "react";
import { ComposerAttachments, type ComposerAttachment } from "./ComposerAttachments.js";

// 外したら一覧から消す、ふつうの使い方
function Harness({ initial, keep = false }: { initial: ComposerAttachment[]; keep?: boolean }) {
  const [items, setItems] = useState(initial);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  return (
    <>
      <ComposerAttachments
        items={items}
        onRemove={id => {
          if (!keep) setItems(current => current.filter(item => item.id !== id));
        }}
        emptyFocusRef={inputRef}
      />
      <textarea ref={inputRef} aria-label="メッセージ" />
    </>
  );
}

const three: ComposerAttachment[] = [
  { id: "a", name: "報告書.pdf" },
  { id: "b", name: "見積もり.xlsx" },
  { id: "c", name: "IMG_2034.png" },
];

describe("ComposerAttachments", () => {
  it("添付を、名前の付いた一覧に、名前のチップで並べる", () => {
    render(<Harness initial={three} />);
    const list = screen.getByRole("list", { name: "添付ファイル" });
    expect(list.querySelectorAll("li")).toHaveLength(3);
    expect(screen.getByText("報告書.pdf")).toBeTruthy();
  });

  it("0件のときは何も描かない", () => {
    const { container } = render(<ComposerAttachments items={[]} onRemove={() => {}} emptyFocusRef={{ current: null }} />);
    expect(container.innerHTML).toBe("");
  });

  it("外すボタンは、どの添付かを含む名前を持ち、押すとその id で onRemove を呼ぶ", () => {
    const onRemove = vi.fn();
    render(<ComposerAttachments items={three} onRemove={onRemove} emptyFocusRef={{ current: null }} />);
    fireEvent.click(screen.getByRole("button", { name: "「見積もり.xlsx」の添付を外す" }));
    expect(onRemove).toHaveBeenCalledWith("b");
  });

  it("外した後は、同じ位置の添付の外すボタンへフォーカスを移す", () => {
    render(<Harness initial={three} />);
    act(() => screen.getByRole("button", { name: "「見積もり.xlsx」の添付を外す" }).click());
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "「IMG_2034.png」の添付を外す" }));
  });

  it("末尾を外した後は、1つ前の添付の外すボタンへフォーカスを移す", () => {
    render(<Harness initial={three} />);
    act(() => screen.getByRole("button", { name: "「IMG_2034.png」の添付を外す" }).click());
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "「見積もり.xlsx」の添付を外す" }));
  });

  it("最後の1件を外した後は、emptyFocusRef（入力欄）へフォーカスを移す", () => {
    render(<Harness initial={[three[0]]} />);
    act(() => screen.getByRole("button", { name: "「報告書.pdf」の添付を外す" }).click());
    expect(screen.queryByRole("list")).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "メッセージ" }));
  });

  it("使う側が一覧から消さなかったときは、フォーカスを動かさない", () => {
    render(<Harness initial={three} keep />);
    const button = screen.getByRole("button", { name: "「見積もり.xlsx」の添付を外す" });
    button.focus();
    act(() => button.click());
    expect(document.activeElement).toBe(button);
  });

  it("割合のないアップロード中は、スピナーと「アップロード中」の文字を出す", () => {
    render(<Harness initial={[{ id: "a", name: "報告書.pdf", uploading: true }]} />);
    expect(screen.getByText("アップロード中")).toBeTruthy();
    expect(screen.queryByRole("progressbar")).toBeNull();
  });

  it("割合のあるアップロード中は、名前の付いた Progress の棒を出す", () => {
    render(<Harness initial={[{ id: "a", name: "報告書.pdf", uploading: true, progress: 40 }]} />);
    const bar = screen.getByRole("progressbar", { name: "「報告書.pdf」をアップロード中" });
    expect(bar.getAttribute("value")).toBe("40");
  });

  it("エラーは文字で出し、アップロード中より優先し、読み上げでは添付の名前を先に読む", () => {
    render(
      <Harness
        initial={[{ id: "a", name: "報告書.pdf", uploading: true, error: "アップロードできませんでした。もう一度添付してください。" }]}
      />,
    );
    expect(screen.queryByText("アップロード中")).toBeNull();
    const message = screen.getByText("アップロードできませんでした。もう一度添付してください。", { exact: false });
    expect(message.textContent).toBe("「報告書.pdf」：アップロードできませんでした。もう一度添付してください。");
    expect(message.closest("[aria-live]")?.getAttribute("aria-live")).toBe("polite");
  });

  it("状態の読み上げの領域は、状態がないときも置いておく", () => {
    render(<Harness initial={[three[0]]} />);
    expect(screen.getByRole("listitem").querySelector('[aria-live="polite"]')).toBeTruthy();
  });

  it("ul の標準の属性を受け取り、aria-label で一覧の名前を変えられる", () => {
    render(<ComposerAttachments items={three} onRemove={() => {}} emptyFocusRef={{ current: null }} aria-label="返信に添付したファイル" />);
    expect(screen.getByRole("list", { name: "返信に添付したファイル" })).toBeTruthy();
  });

  it("状態のある添付は1行を使い、状態のない添付は並べる", () => {
    render(
      <Harness
        initial={[
          { id: "a", name: "報告書.pdf" },
          { id: "b", name: "録画.mp4", error: "アップロードできませんでした。" },
          { id: "c", name: "見積もり.xlsx", uploading: true },
        ]}
      />,
    );
    const items = screen.getAllByRole("listitem");
    expect(items[0].className).not.toContain("basis-full");
    expect(items[1].className).toContain("basis-full");
    expect(items[2].className).toContain("basis-full");
  });
});
