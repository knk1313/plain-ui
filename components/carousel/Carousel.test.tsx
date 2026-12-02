import { act, fireEvent, render, screen } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { Carousel } from "./index.js";

const slides = ["議事録", "週報", "企画書"].map(t => <p key={t}>{t}</p>);
const visibleSlide = () => screen.getAllByRole("group", { hidden: true }).find(el => !el.hidden);
const button = (name: string) => screen.getByRole("button", { name });
const liveValue = () => visibleSlide()?.parentElement?.getAttribute("aria-live");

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

  it("マウスやフォーカスで一時停止している間は、替わったスライドを読ませる（aria-live を polite に戻す）", () => {
    vi.useFakeTimers();
    render(
      <Carousel aria-label="テンプレート" autoPlay>
        {slides}
      </Carousel>,
    );
    const region = screen.getByRole("region");
    expect(liveValue()).toBe("off");
    fireEvent.mouseEnter(region);
    expect(liveValue()).toBe("polite");
    fireEvent.mouseLeave(region);
    expect(liveValue()).toBe("off");
    // キーボードの利用者が「次のスライド」にフォーカスして押すと、替わったスライドが読まれる
    fireEvent.focus(button("次のスライド"));
    expect(liveValue()).toBe("polite");
    fireEvent.click(button("次のスライド"));
    expect(visibleSlide()?.textContent).toBe("週報");
    expect(liveValue()).toBe("polite");
    fireEvent.blur(button("次のスライド"), { relatedTarget: document.body });
    expect(liveValue()).toBe("off");
  });

  it("スライドが1枚以下のときは、autoPlay でも止めるボタンを置かない", () => {
    const { rerender } = render(
      <Carousel aria-label="テンプレート" autoPlay>
        <p>議事録</p>
      </Carousel>,
    );
    expect(screen.queryByRole("button", { name: /自動/ })).toBeNull();
    expect(liveValue()).toBe("polite");
    rerender(
      <Carousel aria-label="テンプレート" autoPlay>
        {[]}
      </Carousel>,
    );
    expect(screen.queryByRole("button", { name: /自動/ })).toBeNull();
    rerender(
      <Carousel aria-label="テンプレート" autoPlay>
        {slides}
      </Carousel>,
    );
    expect(button("自動の切り替えを止める")).toBeTruthy();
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

  it("動きを減らす設定でも、サーバーで描いた HTML と食い違わずにハイドレーションし、描いた後に止めた状態にする", async () => {
    vi.useFakeTimers();
    const element = (
      <Carousel aria-label="テンプレート" autoPlay>
        {slides}
      </Carousel>
    );
    // サーバーには matchMedia がないので、自動で送る形で描く
    const container = document.createElement("div");
    container.innerHTML = renderToString(element);
    document.body.appendChild(container);
    expect(container.querySelector("[aria-live]")?.getAttribute("aria-live")).toBe("off");

    mockReducedMotion(true);
    const onRecoverableError = vi.fn();
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    let root: ReturnType<typeof hydrateRoot> | undefined;
    await act(async () => {
      root = hydrateRoot(container, element, { onRecoverableError });
    });
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
    expect(button("自動で切り替える")).toBeTruthy();
    expect(liveValue()).toBe("polite");
    act(() => vi.advanceTimersByTime(20000));
    expect(visibleSlide()?.textContent).toBe("議事録");
    act(() => root?.unmount());
    container.remove();
  });

  it("名前がないと、開発時に1回だけ知らせる", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = render(<Carousel>{slides}</Carousel>);
    rerender(<Carousel>{slides}</Carousel>);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("前と次のボタンは aria-controls でスライドの並びを指し、見えないスライドは hidden にして Tab で止めない", () => {
    render(<Carousel aria-label="テンプレート">{slides}</Carousel>);
    const groups = screen.getAllByRole("group", { hidden: true });
    expect(groups.map(g => g.hidden)).toEqual([false, true, true]);
    const listId = groups[0]!.parentElement!.id;
    expect(listId).not.toBe("");
    expect(button("前のスライド").getAttribute("aria-controls")).toBe(listId);
    expect(button("次のスライド").getAttribute("aria-controls")).toBe(listId);
    fireEvent.click(button("次のスライド"));
    expect(screen.getAllByRole("group", { hidden: true }).map(g => g.hidden)).toEqual([true, false, true]);
    expect(visibleSlide()?.getAttribute("aria-label")).toBe("3枚中2枚目");
  });

  it("今の位置は、印の形と「2 / 3」の文字で示し、スライドの名前と二重に読ませない", () => {
    render(<Carousel aria-label="テンプレート">{slides}</Carousel>);
    fireEvent.click(button("次のスライド"));
    const position = screen.getByText("2 / 3");
    const indicator = position.parentElement!;
    expect(indicator.getAttribute("aria-hidden")).toBe("true");
    // 今のスライドの印だけ横に長い
    const dots = Array.from(indicator.querySelectorAll("span > span"));
    expect(dots.map(dot => dot.className.includes("w-4"))).toEqual([false, true, false]);
  });

  it("スライドが1枚のときは、前と次のボタンを押せなくし、押しても替えない", () => {
    render(
      <Carousel aria-label="テンプレート">
        <p>議事録</p>
      </Carousel>,
    );
    for (const name of ["前のスライド", "次のスライド"]) {
      expect(button(name).getAttribute("aria-disabled")).toBe("true");
      fireEvent.click(button(name));
    }
    expect(visibleSlide()?.textContent).toBe("議事録");
    expect(screen.getByText("1 / 1")).toBeTruthy();
  });

  it("スライドが0枚でも描け、位置を「0 / 0」で示す", () => {
    render(<Carousel aria-label="テンプレート">{[]}</Carousel>);
    expect(screen.getByRole("region", { name: "テンプレート" })).toBeTruthy();
    expect(screen.getByText("0 / 0")).toBeTruthy();
    expect(button("次のスライド").getAttribute("aria-disabled")).toBe("true");
  });

  it("止めるボタンは、押した後も同じボタンにフォーカスを残し、名前だけを替える。aria-pressed は使わない", () => {
    render(
      <Carousel aria-label="テンプレート" autoPlay>
        {slides}
      </Carousel>,
    );
    const toggle = button("自動の切り替えを止める");
    toggle.focus();
    fireEvent.click(toggle);
    expect(button("自動で切り替える")).toBe(toggle);
    expect(document.activeElement).toBe(toggle);
    expect(toggle.hasAttribute("aria-pressed")).toBe(false);
  });
});
