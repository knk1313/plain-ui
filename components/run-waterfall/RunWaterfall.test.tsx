import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { RunWaterfall, formatDuration, type RunStep } from "./RunWaterfall.js";

const steps: RunStep[] = [
  { id: "a", label: "調べる", kind: "tool", start: 0, duration: 2000, status: "completed", detail: <p>ログ</p> },
  { id: "b", label: "読む", start: 0, duration: 1000, status: "completed", parentId: "a" },
  { id: "c", label: "待つ", kind: "wait", start: 2000, duration: 1000, status: "failed" },
  { id: "d", label: "止めた", start: 3000, duration: 1000, status: "cancelled" },
  { id: "e", label: "動いている", start: 4000, duration: 1000, status: "running" },
];

function Waterfall() {
  const [id, setId] = useState<string | undefined>();
  return <RunWaterfall steps={steps} selectedId={id} onSelect={setId} />;
}

describe("RunWaterfall", () => {
  it("どの状態も、名前、種類、状態、時間を文字で読み上げる", () => {
    render(<Waterfall />);
    const text = screen.getAllByRole("listitem").map(li => li.textContent).join("\n");
    for (const word of ["完了", "失敗", "中止", "実行中", "（ツール）", "（待ち）", "2.0秒かかった"]) expect(text).toContain(word);
  });

  it("入れ子の手順は、親より字下げする", () => {
    render(<Waterfall />);
    const pad = (name: string) => screen.getByText(name).parentElement!.style.paddingLeft;
    expect(pad("調べる")).toBe("0rem");
    expect(pad("読む")).toBe("1.25rem");
  });

  it("手順を押すと詳細が開き、もう一度押すと閉じる", () => {
    render(<Waterfall />);
    const button = screen.getByRole("button", { name: /調べる/ });
    expect(button.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(button);
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(button.getAttribute("aria-current")).toBe("true");
    expect(screen.getByText("ログ")).toBeTruthy();
    fireEvent.click(button);
    expect(screen.queryByText("ログ")).toBeNull();
  });

  it("詳細のない手順は aria-expanded を付けない", () => {
    render(<Waterfall />);
    expect(screen.getByRole("button", { name: /読む/ }).getAttribute("aria-expanded")).toBeNull();
  });

  it("帯の位置と幅を、全体の長さに対する割合で描く", () => {
    const { container } = render(<Waterfall />);
    const bars = container.querySelectorAll<HTMLElement>("span.absolute[style*=width]");
    expect(bars[2]!.style.left).toBe("40%");
    expect(bars[2]!.style.width).toBe("20%");
  });

  it("詳細のある手順だけに、開ける矢印を出す", () => {
    const { container } = render(<Waterfall />);
    expect(screen.getByRole("button", { name: /調べる/ }).querySelector("svg.lucide-chevron-down")).not.toBeNull();
    expect(screen.getByRole("button", { name: /読む/ }).querySelector("svg.lucide-chevron-down")).toBeNull();
    expect(container).toBeTruthy();
  });

  it("手順がないときは文だけを出す", () => {
    render(<RunWaterfall steps={[]} onSelect={() => {}} />);
    expect(screen.getByText("実行の記録はありません。")).toBeTruthy();
  });

  it("時間を読みやすい単位にする", () => {
    expect(formatDuration(420)).toBe("420ミリ秒");
    expect(formatDuration(2400)).toBe("2.4秒");
    expect(formatDuration(65000)).toBe("1分5秒");
  });

  it("丸めて単位の上限に届いた時間は、上の単位に繰り上げる", () => {
    // 「1000ミリ秒」「60.0秒」「1分60秒」と書かない
    expect(formatDuration(999.4)).toBe("999ミリ秒");
    expect(formatDuration(999.6)).toBe("1.0秒");
    expect(formatDuration(59949)).toBe("59.9秒");
    expect(formatDuration(59960)).toBe("1分0秒");
    expect(formatDuration(119499)).toBe("1分59秒");
    expect(formatDuration(119600)).toBe("2分0秒");
  });
});
