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
});
