import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { installPopoverPolyfill } from "../../../test/popover.js";
import { Board } from "./Board.js";
import type { BoardTask } from "./data.js";

installPopoverPolyfill();

afterEach(() => {
  vi.unstubAllGlobals();
});

const tasks: BoardTask[] = [
  { id: "a", title: "議事録を共有する", column: "todo", kind: "文書", assignee: "青木 遥", due: new Date(2026, 11, 5) },
  { id: "b", title: "予算の案を見直す", column: "doing", kind: "経理", assignee: "石田 蓮", due: new Date(2026, 11, 8) },
];

function column(name: string) {
  return screen.getByRole("region", { name: new RegExp(`^${name}`) });
}

function cardsIn(name: string) {
  return within(column(name))
    .queryAllByRole("listitem")
    .map(item => item.querySelector("p")?.textContent);
}

function liveRegion() {
  return document.querySelector('[aria-live="polite"]');
}

// ドラッグの間に受け渡すデータ。jsdom は DataTransfer を持たないので、使う分だけ作る
function dataTransfer() {
  const data = new Map<string, string>();
  return {
    setData: (type: string, value: string) => data.set(type, value),
    getData: (type: string) => data.get(type) ?? "",
    dropEffect: "none",
    effectAllowed: "all",
    types: [] as string[],
  };
}

function dragCard(title: string, to: string) {
  const card = screen.getByText(title).closest("li")!;
  const transfer = dataTransfer();
  fireEvent.dragStart(card, { dataTransfer: transfer });
  fireEvent.dragOver(column(to), { dataTransfer: transfer });
  fireEvent.drop(column(to), { dataTransfer: transfer });
  fireEvent.dragEnd(card, { dataTransfer: transfer });
}

describe("Board", () => {
  it("カードのメニューには、今の列のほかの列だけを、移す先として並べる", () => {
    render(<Board initial={tasks} />);
    const button = screen.getByRole("button", { name: "「議事録を共有する」の操作" });
    act(() => fireEvent.click(button));
    const items = screen.getAllByRole("menuitem").map(item => item.textContent);
    expect(items).toEqual(["「進行中」に移す", "「確認待ち」に移す", "「完了」に移す"]);
  });

  it("メニューで移すと、カードを移した先の列の末尾に置き、読み上げで伝え、移したカードのメニューのボタンへフォーカスを移す", () => {
    render(<Board initial={tasks} />);
    act(() => fireEvent.click(screen.getByRole("button", { name: "「議事録を共有する」の操作" })));
    act(() => fireEvent.click(screen.getByRole("menuitem", { name: "「進行中」に移す" })));

    expect(cardsIn("未着手")).toEqual([]);
    expect(cardsIn("進行中")).toEqual(["予算の案を見直す", "議事録を共有する"]);
    expect(liveRegion()?.textContent).toBe("「議事録を共有する」を「進行中」に移しました。");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "「議事録を共有する」の操作" }));
  });

  it("カードを別の列へドラッグして落とすと、移して読み上げで伝える", () => {
    render(<Board initial={tasks} />);
    dragCard("予算の案を見直す", "完了");

    expect(cardsIn("進行中")).toEqual([]);
    expect(cardsIn("完了")).toEqual(["予算の案を見直す"]);
    expect(liveRegion()?.textContent).toBe("「予算の案を見直す」を「完了」に移しました。");
  });

  it("ドラッグしている間は、上にある列を、落とせる先として枠の色で示す", () => {
    render(<Board initial={tasks} />);
    const card = screen.getByText("議事録を共有する").closest("li")!;
    const transfer = dataTransfer();
    fireEvent.dragStart(card, { dataTransfer: transfer });
    fireEvent.dragOver(column("確認待ち"), { dataTransfer: transfer });
    expect(column("確認待ち").classList.contains("border-primary")).toBe(true);
    fireEvent.dragEnd(card, { dataTransfer: transfer });
    expect(column("確認待ち").classList.contains("border-primary")).toBe(false);
  });

  it("同じ列に落としたときは、移さず、読み上げも出さない", () => {
    render(<Board initial={tasks} />);
    dragCard("議事録を共有する", "未着手");
    expect(cardsIn("未着手")).toEqual(["議事録を共有する"]);
    expect(liveRegion()?.textContent).toBe("");
  });

  it("ボードのカードではないもののドラッグは、受け付けない", () => {
    render(<Board initial={tasks} />);
    const transfer = dataTransfer();
    const over = fireEvent.dragOver(column("完了"), { dataTransfer: transfer });
    // preventDefault していなければ、ブラウザは落とせない先として扱う
    expect(over).toBe(true);
    expect(column("完了").classList.contains("border-primary")).toBe(false);
  });

  it("マウスではカードをドラッグでき、つかめる形のカーソルにする", () => {
    render(<Board initial={tasks} />);
    const card = screen.getByText("議事録を共有する").closest("li")!;
    expect(card.getAttribute("draggable")).toBe("true");
    expect(card.classList.contains("cursor-grab")).toBe(true);
  });

  it("指で操る端末では、カードをドラッグできるようにせず、メニューで移す", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query === "(pointer: coarse)",
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    render(<Board initial={tasks} />);
    const card = screen.getByText("議事録を共有する").closest("li")!;
    expect(card.getAttribute("draggable")).toBe("false");
    expect(card.classList.contains("cursor-grab")).toBe(false);
    expect(screen.getByRole("button", { name: "「議事録を共有する」の操作" })).toBeTruthy();
  });
});
