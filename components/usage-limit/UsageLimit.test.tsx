import { render, screen } from "@testing-library/react";
import { UsageLimit } from "./UsageLimit.js";

const resetsAt = new Date(2026, 11, 8, 9, 0);

describe("UsageLimit", () => {
  it("名前の付いたメーターで、残りの量を示す", () => {
    render(<UsageLimit title="今週の利用" remaining={64} resetsAt={resetsAt} />);
    const meter = screen.getByRole("meter", { name: "今週の利用" });
    expect(meter.getAttribute("value")).toBe("64");
    expect(meter.getAttribute("max")).toBe("100");
    expect(meter.getAttribute("aria-valuetext")).toBe("残り64%");
  });

  it("いつ戻るかを日付と時刻の文字で書き、メーターの説明に結ぶ", () => {
    render(<UsageLimit title="今週の利用" remaining={64} resetsAt={resetsAt} />);
    const text = screen.getByText("2026年12月8日 9:00に、使える量が戻ります。");
    const meter = screen.getByRole("meter");
    expect(meter.getAttribute("aria-describedby")?.split(" ")).toContain(text.id);
  });

  it("残りの範囲を文字で示す", () => {
    const { rerender } = render(<UsageLimit title="今週の利用" remaining={64} resetsAt={resetsAt} />);
    expect(screen.getByText("余裕あり")).toBeTruthy();
    rerender(<UsageLimit title="今週の利用" remaining={20} resetsAt={resetsAt} />);
    expect(screen.getByText("少なめ")).toBeTruthy();
    rerender(<UsageLimit title="今週の利用" remaining={5} resetsAt={resetsAt} />);
    expect(screen.getByText("残りわずか")).toBeTruthy();
  });

  it("上限に達したら、文字でそう書き、戻るまで使えないことを書く", () => {
    render(<UsageLimit title="今週の利用" remaining={0} resetsAt={resetsAt} />);
    expect(screen.getByText("上限に達した")).toBeTruthy();
    expect(screen.getByText("2026年12月8日 9:00に、使える量が戻ります。それまでは使えません。")).toBeTruthy();
  });

  it("valueText を渡すと、その文字を出して読ませる", () => {
    render(<UsageLimit title="今月の画像の生成" remaining={120} max={500} valueText="残り 120回 / 500回" resetsAt={resetsAt} />);
    expect(screen.getByRole("meter").getAttribute("aria-valuetext")).toBe("残り 120回 / 500回");
  });

  it("範囲の境目は、上限の10%と30%を「少なめ」に含める", () => {
    const { rerender } = render(<UsageLimit title="今週の利用" remaining={31} resetsAt={resetsAt} />);
    expect(screen.getByText("余裕あり")).toBeTruthy();
    rerender(<UsageLimit title="今週の利用" remaining={30} resetsAt={resetsAt} />);
    expect(screen.getByText("少なめ")).toBeTruthy();
    rerender(<UsageLimit title="今週の利用" remaining={10} resetsAt={resetsAt} />);
    expect(screen.getByText("少なめ")).toBeTruthy();
    rerender(<UsageLimit title="今週の利用" remaining={9} resetsAt={resetsAt} />);
    expect(screen.getByText("残りわずか")).toBeTruthy();
  });

  it.each([
    [64, "余裕あり", "text-success-text"],
    [20, "少なめ", "text-warning-text"],
    [5, "残りわずか", "text-danger-text"],
    [0, "上限に達した", "text-danger-text"],
  ] as const)("残り %s のときは「%s」を、その範囲の色の文字で書く", (remaining, label, color) => {
    render(<UsageLimit title="今週の利用" remaining={remaining} resetsAt={resetsAt} />);
    expect(screen.getByText(label).className).toContain(color);
  });

  it("0より小さい残りは0として描き、上限に達したと書く", () => {
    render(<UsageLimit title="今週の利用" remaining={-3} resetsAt={resetsAt} />);
    const meter = screen.getByRole("meter", { name: "今週の利用" });
    expect(meter.getAttribute("value")).toBe("0");
    expect(meter.getAttribute("aria-valuetext")).toBe("残り0%");
    expect(screen.getByText("上限に達した")).toBeTruthy();
  });
});
