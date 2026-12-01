import { fireEvent, render, screen } from "@testing-library/react";
import { useRef, useState } from "react";
import { TagGroup, type TagGroupItem } from "./index.js";

const initialTags: TagGroupItem[] = [
  { key: "estimate", label: "見積もり" },
  { key: "proposal", label: "提案書" },
  { key: "contract", label: "契約書" },
];

// タグを外の状態で持ち、外したら消す。すべて消えたら「タグを付ける」のボタンへフォーカスを移す
function Tags({ initial = initialTags, onRemove }: { initial?: TagGroupItem[]; onRemove?: (key: string) => void }) {
  const [tags, setTags] = useState(initial);
  const addRef = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button type="button" ref={addRef}>
        タグを付ける
      </button>
      <TagGroup
        aria-label="付けたタグ"
        items={tags}
        onRemove={key => {
          onRemove?.(key);
          setTags(current => current.filter(tag => tag.key !== key));
        }}
        removeLabel={item => `「${item.label}」のタグを外す`}
        onEmpty={() => addRef.current?.focus()}
      />
    </>
  );
}

const removeButton = (label: string) => screen.getByRole("button", { name: `「${label}」のタグを外す` });

describe("TagGroup", () => {
  afterEach(() => vi.restoreAllMocks());

  it("名前の付いた list に、タグを listitem で並べる", () => {
    render(<Tags />);
    const list = screen.getByRole("list", { name: "付けたタグ" });
    expect(list.tagName).toBe("UL");
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
  });

  it("Tabキーで止まる外すボタンは1つ（先頭）だけにする", () => {
    render(<Tags />);
    expect(removeButton("見積もり").tabIndex).toBe(0);
    expect(removeButton("提案書").tabIndex).toBe(-1);
    expect(removeButton("契約書").tabIndex).toBe(-1);
  });

  it("左右の矢印キーで隣へ、Home・Endで最初と最後へ移り、移った先を Tabキーで止まる位置にする", () => {
    render(<Tags />);
    removeButton("見積もり").focus();
    fireEvent.keyDown(removeButton("見積もり"), { key: "ArrowRight" });
    expect(document.activeElement).toBe(removeButton("提案書"));
    expect(removeButton("提案書").tabIndex).toBe(0);
    expect(removeButton("見積もり").tabIndex).toBe(-1);
    fireEvent.keyDown(removeButton("提案書"), { key: "End" });
    expect(document.activeElement).toBe(removeButton("契約書"));
    fireEvent.keyDown(removeButton("契約書"), { key: "ArrowLeft" });
    expect(document.activeElement).toBe(removeButton("提案書"));
    fireEvent.keyDown(removeButton("提案書"), { key: "Home" });
    expect(document.activeElement).toBe(removeButton("見積もり"));
  });

  it("端では回らず、矢印キーのイベントを使う側へ渡す", () => {
    // 使う側（トークン入力）が受け取ったイベントが、TagGroup に止められていないかを記録する
    const seen: boolean[] = [];
    render(
      <div onKeyDown={event => seen.push(event.defaultPrevented)}>
        <Tags />
      </div>,
    );
    removeButton("契約書").focus();
    fireEvent.keyDown(removeButton("契約書"), { key: "ArrowRight" });
    expect(document.activeElement).toBe(removeButton("契約書"));
    expect(seen).toEqual([false]);
    removeButton("見積もり").focus();
    fireEvent.keyDown(removeButton("見積もり"), { key: "ArrowLeft" });
    expect(document.activeElement).toBe(removeButton("見積もり"));
    expect(seen).toEqual([false, false]);
  });

  it("修飾キーを押しながらの矢印キーでは移らない（ブラウザの戻るなどに任せる）", () => {
    render(<Tags />);
    removeButton("見積もり").focus();
    fireEvent.keyDown(removeButton("見積もり"), { key: "ArrowRight", altKey: true });
    expect(document.activeElement).toBe(removeButton("見積もり"));
  });

  it("Delete キーで外し、同じ位置の次のタグへフォーカスを移す", () => {
    const onRemove = vi.fn();
    render(<Tags onRemove={onRemove} />);
    removeButton("見積もり").focus();
    fireEvent.keyDown(removeButton("見積もり"), { key: "Delete" });
    expect(onRemove).toHaveBeenCalledWith("estimate");
    expect(screen.queryByRole("button", { name: "「見積もり」のタグを外す" })).toBeNull();
    expect(document.activeElement).toBe(removeButton("提案書"));
    expect(removeButton("提案書").tabIndex).toBe(0);
  });

  it("Backspace キーでも外す。末尾のタグを外したら、前のタグへフォーカスを移す", () => {
    const onRemove = vi.fn();
    render(<Tags onRemove={onRemove} />);
    removeButton("契約書").focus();
    fireEvent.keyDown(removeButton("契約書"), { key: "Backspace" });
    expect(onRemove).toHaveBeenCalledWith("contract");
    expect(document.activeElement).toBe(removeButton("提案書"));
  });

  it("外すボタンを押して外したときも、次のタグへフォーカスを移す", () => {
    render(<Tags />);
    removeButton("提案書").focus();
    fireEvent.click(removeButton("提案書"));
    expect(document.activeElement).toBe(removeButton("契約書"));
  });

  it("すべて外したら、並びを描かず、onEmpty を呼んでフォーカスを移させる", () => {
    render(<Tags initial={[{ key: "estimate", label: "見積もり" }]} />);
    removeButton("見積もり").focus();
    fireEvent.keyDown(removeButton("見積もり"), { key: "Delete" });
    expect(screen.queryByRole("list")).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "タグを付ける" }));
  });

  it("使う側が items から消さないうちは、フォーカスを動かさない", () => {
    const onRemove = vi.fn();
    render(
      <TagGroup
        aria-label="付けたタグ"
        items={initialTags}
        onRemove={onRemove}
        removeLabel={item => `「${item.label}」のタグを外す`}
        onEmpty={() => {}}
      />,
    );
    removeButton("見積もり").focus();
    fireEvent.keyDown(removeButton("見積もり"), { key: "Delete" });
    expect(onRemove).toHaveBeenCalledWith("estimate");
    expect(document.activeElement).toBe(removeButton("見積もり"));
  });

  it("onRemove を渡さないときは、外すボタンを置かず、文字だけを並べる", () => {
    render(<TagGroup aria-label="付けたタグ" items={initialTags} />);
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("名前がないときは、開発時に1回だけ知らせる", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = render(<TagGroup items={initialTags} />);
    rerender(<TagGroup items={initialTags} />);
    expect(warn).toHaveBeenCalledTimes(1);
  });
});
