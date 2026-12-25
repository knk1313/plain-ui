import { useState } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { installPopoverPolyfill } from "../../test/popover.js";
import { installDialogPolyfill } from "../../test/dialog.js";
import { Rewind, type Checkpoint } from "./Rewind.js";

installPopoverPolyfill();
beforeAll(installDialogPolyfill);

const checkpoints: Checkpoint[] = [
  { id: "a", label: "最初", effect: "最初に戻ります" },
  { id: "b", label: "途中" },
  { id: "c", label: "いま" },
];

describe("Rewind", () => {
  it("いまの位置に「現在」を出し、aria-current を付ける。現在より後ろの地点は戻す先にしない", () => {
    render(<Rewind checkpoints={checkpoints} currentId="b" onRewind={() => {}} />);
    expect(screen.getByText("現在")).toBeTruthy();
    expect(screen.getAllByRole("listitem")[1]!.getAttribute("aria-current")).toBe("step");
    expect(screen.getAllByRole("button", { name: "ここに戻す" })).toHaveLength(1);
  });

  it("「ここに戻す」を押しても、確認を通すまで onRewind は呼ばない", () => {
    const onRewind = vi.fn();
    render(<Rewind checkpoints={checkpoints} currentId="c" onRewind={onRewind} />);
    fireEvent.click(screen.getAllByRole("button", { name: "ここに戻す" })[0]!);
    expect(onRewind).not.toHaveBeenCalled();
    expect(screen.getByText("「最初」の時点に戻します。")).toBeTruthy();
    expect(screen.getByText("最初に戻ります")).toBeTruthy();
    expect(screen.getByText("以降の2件の履歴は、戻すと表示されなくなります。")).toBeTruthy();
  });

  it("確認で「戻す」を押すと、その id で onRewind を呼ぶ", async () => {
    const onRewind = vi.fn();
    render(<Rewind checkpoints={checkpoints} currentId="c" onRewind={onRewind} />);
    fireEvent.click(screen.getAllByRole("button", { name: "ここに戻す" })[0]!);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "戻す" }));
    });
    expect(onRewind).toHaveBeenCalledWith("a");
  });

  it("「やめる」では呼ばない", () => {
    const onRewind = vi.fn();
    render(<Rewind checkpoints={checkpoints} currentId="c" onRewind={onRewind} />);
    fireEvent.click(screen.getAllByRole("button", { name: "ここに戻す" })[0]!);
    fireEvent.click(screen.getByRole("button", { name: "やめる" }));
    expect(onRewind).not.toHaveBeenCalled();
  });

  it("失敗したときは、エラーを出して、確認を残す", async () => {
    const onRewind = vi.fn().mockRejectedValue(new Error("x"));
    render(<Rewind checkpoints={checkpoints} currentId="c" onRewind={onRewind} />);
    fireEvent.click(screen.getAllByRole("button", { name: "ここに戻す" })[0]!);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "戻す" }));
    });
    expect(screen.getByRole("alert").textContent).toContain("戻せませんでした");
  });

  it("失敗した後に開き直した確認には、前の失敗のエラーを出さない", async () => {
    const onRewind = vi.fn().mockRejectedValue(new Error("x"));
    render(<Rewind checkpoints={checkpoints} currentId="c" onRewind={onRewind} />);
    fireEvent.click(screen.getAllByRole("button", { name: "ここに戻す" })[0]!);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "戻す" }));
    });
    fireEvent.click(screen.getByRole("button", { name: "やめる" }));
    fireEvent.click(screen.getAllByRole("button", { name: "ここに戻す" })[1]!);
    expect(screen.getByText("「途中」の時点に戻します。")).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  describe("戻した後のフォーカス", () => {
    // 押した「ここに戻す」は「現在」に替わって消えるので、戻した地点の行へ移す
    async function rewindTo(index: number, onRewind: (set: (id: string) => void) => (id: string) => void | Promise<void>) {
      function Example() {
        const [currentId, setCurrentId] = useState("c");
        return <Rewind checkpoints={checkpoints} currentId={currentId} onRewind={onRewind(setCurrentId)} />;
      }
      render(<Example />);
      const button = screen.getAllByRole("button", { name: "ここに戻す" })[index]!;
      button.focus();
      fireEvent.click(button);
      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: "戻す" }));
      });
    }

    it("使う側が currentId を変えてから終わったとき、戻した地点の行へ移す", async () => {
      await rewindTo(0, set => async id => set(id));
      expect(document.activeElement).toBe(screen.getAllByRole("listitem")[0]);
      expect(document.activeElement?.getAttribute("aria-current")).toBe("step");
    });

    it("使う側が後から currentId を変えたときも、戻した地点の行へ移す", async () => {
      let later = () => {};
      await rewindTo(1, set => id => {
        later = () => set(id);
      });
      expect(document.activeElement).toBe(screen.getAllByRole("button", { name: "ここに戻す" })[1]);
      act(() => later());
      expect(document.activeElement).toBe(screen.getAllByRole("listitem")[1]);
    });

    it("使う側がほかの場所へ移したフォーカスは、奪わない", async () => {
      render(<button type="button">入力欄の代わり</button>);
      const other = screen.getByRole("button", { name: "入力欄の代わり" });
      let later = () => {};
      await rewindTo(0, set => id => {
        later = () => set(id);
      });
      act(() => {
        other.focus();
        later();
      });
      expect(document.activeElement).toBe(other);
    });
  });

  it("disabled のときは、戻すボタンを押せない", () => {
    render(<Rewind checkpoints={checkpoints} currentId="c" onRewind={() => {}} disabled />);
    for (const b of screen.getAllByRole("button", { name: "ここに戻す" })) expect(b.getAttribute("aria-disabled")).toBe("true");
  });

  it("履歴がないときは文だけを出す", () => {
    render(<Rewind checkpoints={[]} currentId="" onRewind={() => {}} />);
    expect(screen.getByText("戻れる地点はありません。")).toBeTruthy();
  });
});
