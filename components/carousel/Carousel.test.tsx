import { act, fireEvent, render, screen } from "@testing-library/react";
import { Carousel } from "./index.js";

const slides = ["議事録", "週報", "企画書"].map(t => <p key={t}>{t}</p>);
const visibleSlide = () => screen.getAllByRole("group", { hidden: true }).find(el => !el.hidden);
const button = (name: string) => screen.getByRole("button", { name });

function mockReducedMotion(reduce: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: reduce && query.includes("reduce"),
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
}

describe("Carousel", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    // @ts-expect-error テストで足した matchMedia を消す
    delete window.matchMedia;
  });

  it("カルーセルとスライドの役割を付け、1枚ずつ見せる。既定では自動で送らず、止めるボタンを置かない", () => {
    render(<Carousel aria-label="テンプレート">{slides}</Carousel>);
    const region = screen.getByRole("region", { name: "テンプレート" });
    expect(region.getAttribute("aria-roledescription")).toBe("カルーセル");
    expect(visibleSlide()?.getAttribute("aria-label")).toBe("3枚中1枚目");
    expect(visibleSlide()?.getAttribute("aria-roledescription")).toBe("スライド");
    expect(screen.queryByRole("button", { name: "自動の切り替えを止める" })).toBeNull();
    // 自動で送らないときは、替わったスライドを読む
    expect(visibleSlide()?.parentElement?.getAttribute("aria-live")).toBe("polite");
  });

  it("前と次のボタンで送り、端では反対の端へ回る", () => {
    render(<Carousel aria-label="テンプレート">{slides}</Carousel>);
    fireEvent.click(button("次のスライド"));
    expect(visibleSlide()?.textContent).toBe("週報");
    fireEvent.click(button("前のスライド"));
    fireEvent.click(button("前のスライド"));
    expect(visibleSlide()?.textContent).toBe("企画書");
    fireEvent.click(button("次のスライド"));
    expect(visibleSlide()?.textContent).toBe("議事録");
  });

  it("autoPlay で間隔ごとに送り、止めるボタンで止める。止めている間は読み上げの通知を戻す", () => {
    vi.useFakeTimers();
    render(
      <Carousel aria-label="テンプレート" autoPlay interval={6000}>
        {slides}
      </Carousel>,
    );
    expect(visibleSlide()?.parentElement?.getAttribute("aria-live")).toBe("off");
    act(() => vi.advanceTimersByTime(6000));
    expect(visibleSlide()?.textContent).toBe("週報");
    fireEvent.click(button("自動の切り替えを止める"));
    act(() => vi.advanceTimersByTime(12000));
    expect(visibleSlide()?.textContent).toBe("週報");
    expect(visibleSlide()?.parentElement?.getAttribute("aria-live")).toBe("polite");
    fireEvent.click(button("自動で切り替える"));
    act(() => vi.advanceTimersByTime(6000));
    expect(visibleSlide()?.textContent).toBe("企画書");
  });

  it("5000ミリ秒より短い間隔は5000にする。マウスを乗せている間と、中にフォーカスがある間は送らない", () => {
    vi.useFakeTimers();
    render(
      <Carousel aria-label="テンプレート" autoPlay interval={1000}>
        {slides}
      </Carousel>,
    );
    act(() => vi.advanceTimersByTime(4999));
    expect(visibleSlide()?.textContent).toBe("議事録");
    act(() => vi.advanceTimersByTime(1));
    expect(visibleSlide()?.textContent).toBe("週報");
    const region = screen.getByRole("region");
    fireEvent.mouseEnter(region);
    act(() => vi.advanceTimersByTime(10000));
    expect(visibleSlide()?.textContent).toBe("週報");
    fireEvent.mouseLeave(region);
    fireEvent.focus(button("次のスライド"));
    act(() => vi.advanceTimersByTime(10000));
    expect(visibleSlide()?.textContent).toBe("週報");
  });

  it("動きを減らす設定では、autoPlay でも止めた状態から始める", () => {
    vi.useFakeTimers();
    mockReducedMotion(true);
    render(
      <Carousel aria-label="テンプレート" autoPlay>
        {slides}
      </Carousel>,
    );
    expect(button("自動で切り替える")).toBeTruthy();
    act(() => vi.advanceTimersByTime(20000));
    expect(visibleSlide()?.textContent).toBe("議事録");
  });

  it("名前がないと、開発時に1回だけ知らせる", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = render(<Carousel>{slides}</Carousel>);
    rerender(<Carousel>{slides}</Carousel>);
    expect(warn).toHaveBeenCalledTimes(1);
  });
});
