import { render, screen } from "@testing-library/react";
import { ComposerLoader } from "./index.js";

describe("ComposerLoader", () => {
  it("進行中でないときも、中身が空の role=status の領域だけを置く", () => {
    render(<ComposerLoader pending={false} />);
    const region = screen.getByRole("status");
    expect(region.getAttribute("aria-live")).toBe("polite");
    expect(region.getAttribute("aria-atomic")).toBe("true");
    expect(region.textContent).toBe("");
  });

  it("進行中は、同じ領域に「返答を生成しています」だけを出す", () => {
    const { rerender } = render(<ComposerLoader pending={false} />);
    const region = screen.getByRole("status");
    rerender(<ComposerLoader pending />);
    // 領域を作り直さず、同じ要素の中身だけを替える
    expect(screen.getByRole("status")).toBe(region);
    expect(region.textContent).toBe("返答を生成しています");
  });

  it("終わったら、文言を消す。完了の文言は出さない", () => {
    const { rerender } = render(<ComposerLoader pending />);
    rerender(<ComposerLoader pending={false} />);
    expect(screen.getByRole("status").textContent).toBe("");
  });

  it("label で文言を替えられる", () => {
    render(<ComposerLoader pending label="返答を待っています" />);
    expect(screen.getByRole("status").textContent).toBe("返答を待っています");
  });

  it("スピナーは読み上げから外し、動きを減らす設定では回さない", () => {
    const { container } = render(<ComposerLoader pending />);
    const svg = container.querySelector("svg")!;
    expect(svg.getAttribute("aria-hidden")).toBe("true");
    expect(svg.getAttribute("class")).toContain("motion-reduce:animate-none");
  });

  it("className は外側の領域に付ける", () => {
    render(<ComposerLoader pending className="mb-2" />);
    expect(screen.getByRole("status").className).toContain("mb-2");
  });
});
