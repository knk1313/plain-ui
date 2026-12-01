import { render, screen } from "@testing-library/react";
import { AgentStep, AgentSteps } from "./AgentSteps.js";

describe("AgentSteps", () => {
  it("手順を ol の listitem として、進める順に並べる", () => {
    render(
      <AgentSteps aria-label="作業の手順">
        <AgentStep title="検索する" status="done" />
        <AgentStep title="まとめる" status="pending" />
      </AgentSteps>,
    );
    const list = screen.getByRole("list", { name: "作業の手順" });
    expect(list.tagName).toBe("OL");
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  it("状態を、印に加えて文字で書く", () => {
    render(
      <AgentSteps aria-label="作業の手順">
        <AgentStep title="a" status="done" />
        <AgentStep title="b" status="running" />
        <AgentStep title="c" status="pending" />
        <AgentStep title="d" status="failed" />
      </AgentSteps>,
    );
    for (const label of ["済み", "実行中", "待ち", "失敗"]) expect(screen.getByText(label)).toBeTruthy();
  });

  it("印は読み上げから外す", () => {
    const { container } = render(<AgentStep title="検索する" status="done" />);
    for (const svg of container.querySelectorAll("svg")) expect(svg.getAttribute("aria-hidden")).toBe("true");
  });

  it("実行中の手順だけに aria-current=step を付ける", () => {
    render(
      <AgentSteps aria-label="作業の手順">
        <AgentStep title="検索する" status="done" />
        <AgentStep title="読む" status="running" />
      </AgentSteps>,
    );
    const [done, running] = screen.getAllByRole("listitem");
    expect(done.getAttribute("aria-current")).toBeNull();
    expect(running.getAttribute("aria-current")).toBe("step");
  });

  it("失敗は danger の文字にし、補足を続けて書く", () => {
    render(<AgentStep title="読む" status="failed" detail="ページを開けなかった" />);
    expect(screen.getByText("失敗").className).toContain("text-danger-text");
    expect(screen.getByText("：ページを開けなかった")).toBeTruthy();
  });

  it("名前が空の手順を1回だけ知らせる", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = render(<AgentStep title=" " status="pending" />);
    rerender(<AgentStep title=" " status="pending" />);
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });
});
