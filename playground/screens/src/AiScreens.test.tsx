import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { AgentChat } from "./AgentChat.js";
import { ImageGeneration } from "./ImageGeneration.js";
import { workingAgentMessages } from "./data.js";

afterEach(() => {
  vi.useRealTimers();
});

describe("ImageGeneration", () => {
  it("作りたい画像を書かずに生成すると、どう直せばよいかを入力欄の下に出し、入力欄へフォーカスを移す", () => {
    render(<ImageGeneration initialImages={[]} />);
    fireEvent.click(screen.getByRole("button", { name: "生成する" }));
    expect(screen.getByText("作りたい画像を入力してください。")).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "作りたい画像" }));
  });

  it("生成中は、生成する枚数の画像ローダーを置き、終わったら画像に替えて読み上げで伝える", () => {
    vi.useFakeTimers();
    render(<ImageGeneration initialImages={[]} />);
    fireEvent.change(screen.getByRole("textbox", { name: "作りたい画像" }), { target: { value: "冬の湖" } });
    fireEvent.click(screen.getByRole("button", { name: "生成する" }));
    expect(screen.getAllByRole("progressbar").map(bar => bar.getAttribute("aria-label"))).toEqual([
      "1枚目の画像を生成しています",
      "2枚目の画像を生成しています",
    ]);
    act(() => vi.advanceTimersByTime(2000));
    expect(screen.queryAllByRole("progressbar")).toEqual([]);
    expect(screen.getAllByRole("img")).toHaveLength(2);
    expect(document.querySelector('[aria-live="polite"]')?.textContent).toBe("2枚の画像を生成しました。");
  });

  it("失敗した画像の場所に理由と「もう一度生成する」を置き、押すとその1枚を生成し直して、見出しへフォーカスを移す", () => {
    vi.useFakeTimers();
    render(
      <ImageGeneration
        initialImages={[]}
        initialJobs={{
          prompt: "冬の湖",
          jobs: [
            { id: "a", index: 1, progress: 100 },
            { id: "b", index: 2, progress: 40, error: "混み合っているため、生成できませんでした。少し待ってから、もう一度生成してください。" },
          ],
        }}
      />,
    );
    expect(screen.getByRole("alert").textContent).toContain("2枚目の画像を生成できませんでした");
    // 失敗した画像は生成中に数えないが、1枚目が生成中なので、生成するボタンは生成中のまま
    fireEvent.click(screen.getByRole("button", { name: "もう一度生成する" }));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("heading", { level: 2, name: "生成した画像" }));
    expect(screen.getAllByRole("progressbar").map(bar => bar.getAttribute("aria-label"))).toEqual([
      "1枚目の画像を生成しています",
      "2枚目の画像を生成しています",
    ]);
    act(() => vi.advanceTimersByTime(2000));
    expect(screen.queryAllByRole("progressbar")).toEqual([]);
    expect(screen.getAllByRole("img").map(img => img.getAttribute("alt"))).toEqual([
      "「冬の湖」から生成した、1枚目の抽象的な図形の画像",
      "「冬の湖」から生成した、2枚目の抽象的な図形の画像",
    ]);
    // 読み上げの領域は、画面の末尾に置いた最後の1つ（入力欄のエラーの領域とは別）
    expect(Array.from(document.querySelectorAll('[aria-live="polite"]')).at(-1)?.textContent).toBe("2枚の画像を生成しました。");
  });

  it("失敗した画像だけが残っているときは、新しく生成でき、失敗した画像を並びから外す", () => {
    render(
      <ImageGeneration
        initialImages={[]}
        initialJobs={{ prompt: "冬の湖", jobs: [{ id: "b", index: 1, progress: 40, error: "生成できませんでした。もう一度生成してください。" }] }}
      />,
    );
    expect(screen.getByRole("alert").textContent).toContain("画像を生成できませんでした");
    fireEvent.change(screen.getByRole("textbox", { name: "作りたい画像" }), { target: { value: "夏の海" } });
    fireEvent.click(screen.getByRole("button", { name: "生成する" }));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getAllByRole("progressbar")).toHaveLength(2);
  });
});

describe("AgentChat", () => {
  it("返答ごとに、送ったエージェントの名前を見出しに書く", () => {
    render(<AgentChat />);
    const list = screen.getByRole("list", { name: "メッセージ" });
    // アバターの頭文字は読み上げから外すので、見出しの名前には入らない
    expect(within(list).getByRole("heading", { level: 2, name: "リサーチ" })).toBeTruthy();
    expect(within(list).getByRole("heading", { level: 2, name: "ライター" })).toBeTruthy();
  });

  it("送ると、選んだエージェントの名前の見出しで返答し、名前を付けた全文を一度だけ読ませる", () => {
    vi.useFakeTimers();
    render(<AgentChat />);
    fireEvent.change(screen.getByRole("combobox", { name: "送る相手" }), { target: { value: "review" } });
    fireEvent.change(screen.getByRole("textbox", { name: "メッセージ" }), { target: { value: "件名を確かめてください" } });
    fireEvent.click(screen.getByRole("button", { name: "送信する" }));
    expect(screen.getByText("レビューへ、送信中")).toBeTruthy();
    act(() => vi.advanceTimersByTime(1000));
    const list = screen.getByRole("list", { name: "メッセージ" });
    expect(within(list).getAllByRole("heading", { level: 2 }).at(-1)).toBe(within(list).getByRole("heading", { level: 2, name: "レビュー" }));
    // 読み上げの領域は、画面の末尾に置いた最後の1つ（Composer の知らせの領域とは別）
    expect(Array.from(document.querySelectorAll('[aria-live="polite"]')).at(-1)?.textContent).toMatch(/^レビュー：「件名を確かめてください」について答えます。/);
  });

  it("作業中の返答を止めると、手順と考えを残したまま「生成を止めました」と書く", () => {
    render(<AgentChat initial={workingAgentMessages} />);
    fireEvent.click(screen.getByRole("button", { name: "生成を止める" }));
    expect(within(screen.getByRole("list", { name: "メッセージ" })).getByText("生成を止めました")).toBeTruthy();
    expect(screen.getByRole("list", { name: "レビューの作業の手順" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "送信する" })).toBeTruthy();
  });
});
