import { fireEvent, render, screen } from "@testing-library/react";
import { AgentThinking } from "./AgentThinking.js";

describe("AgentThinking", () => {
  it("既定はたたみ、「考えた過程を見る」で開く", () => {
    const { container } = render(
      <AgentThinking thinking={false} seconds={12}>
        考えた過程
      </AgentThinking>,
    );
    const details = container.querySelector("details")!;
    expect(details.open).toBe(false);
    const summary = container.querySelector("summary")!;
    expect(summary.textContent).toContain("考えた過程を見る");
    fireEvent.click(summary);
    expect(details.open).toBe(true);
  });

  it("考え終わったら、考えた秒数を書く", () => {
    render(
      <AgentThinking thinking={false} seconds={12}>
        考えた過程
      </AgentThinking>,
    );
    expect(screen.getByText("12秒考えました")).toBeTruthy();
  });

  it("考えている間は、何秒考えているかと、スピナーを出す", () => {
    const { container, rerender } = render(
      <AgentThinking thinking seconds={3}>
        考えた過程
      </AgentThinking>,
    );
    expect(screen.getByText("考えています（3秒）")).toBeTruthy();
    expect(container.querySelector(".animate-spin")).not.toBeNull();
    rerender(
      <AgentThinking thinking={false} seconds={4}>
        考えた過程
      </AgentThinking>,
    );
    expect(screen.getByText("4秒考えました")).toBeTruthy();
    expect(container.querySelector(".animate-spin")).toBeNull();
  });

  it("秒数を「12秒」「1分5秒」と書き、負の値と小数をそろえる", () => {
    const cases: Array<[number, string]> = [
      [12, "12秒考えました"],
      [65, "1分5秒考えました"],
      [120, "2分考えました"],
      [-3, "0秒考えました"],
      [2.9, "2秒考えました"],
      [Number.NaN, "0秒考えました"],
    ];
    for (const [seconds, text] of cases) {
      const { unmount } = render(
        <AgentThinking thinking={false} seconds={seconds}>
          考えた過程
        </AgentThinking>,
      );
      expect(screen.getByText(text)).toBeTruthy();
      unmount();
    }
  });

  it("考えた過程の文を、読み上げの領域に入れない", () => {
    const { container } = render(
      <AgentThinking thinking seconds={1}>
        考えた過程
      </AgentThinking>,
    );
    expect(container.querySelector("[aria-live]")).toBeNull();
    expect(container.querySelector("[role='status']")).toBeNull();
  });

  it("もう一度押すとたたみ、開閉の状態はネイティブの details で読み上げに伝える", () => {
    const { container } = render(
      <AgentThinking thinking={false} seconds={12}>
        考えた過程
      </AgentThinking>,
    );
    const details = container.querySelector("details")!;
    const summary = container.querySelector("summary")!;
    // 開閉とキーボード（Enter、Space）をブラウザーに任せるため、summary は details の最初の子にする
    expect(details.firstElementChild).toBe(summary);
    fireEvent.click(summary);
    expect(details.open).toBe(true);
    fireEvent.click(summary);
    expect(details.open).toBe(false);
  });

  it("開閉の行にはフォーカスの輪を出し、押せる範囲を44px以上にする。右の印は読み上げから外す", () => {
    const { container } = render(
      <AgentThinking thinking={false} seconds={12}>
        考えた過程
      </AgentThinking>,
    );
    const summary = container.querySelector("summary")!;
    expect(summary.className).toContain("focus-visible:ring-2");
    expect(summary.className).toContain("min-h-11");
    for (const svg of summary.querySelectorAll("svg")) expect(svg.getAttribute("aria-hidden")).toBe("true");
  });

  it("考えている間も、開いて過程を読める", () => {
    const { container } = render(
      <AgentThinking thinking seconds={5}>
        関係するページを探している
      </AgentThinking>,
    );
    fireEvent.click(container.querySelector("summary")!);
    expect(container.querySelector("details")!.open).toBe(true);
    expect(screen.getByText("関係するページを探している")).toBeTruthy();
  });
});
