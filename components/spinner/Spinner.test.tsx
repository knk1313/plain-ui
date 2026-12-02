import { render, screen } from "@testing-library/react";
import { Spinner } from "./Spinner.js";

describe("Spinner", () => {
  it("読み上げから外し、動きを減らす設定では回さない", () => {
    const { container } = render(<Spinner />);
    const svg = container.querySelector("svg")!;
    expect(svg.getAttribute("aria-hidden")).toBe("true");
    expect(svg.getAttribute("class")).toContain("motion-reduce:animate-none");
  });

  it("役割を持たず、隣の文言だけが読み上げられる", () => {
    render(
      <p>
        <Spinner />
        <span>読み込み中</span>
      </p>,
    );
    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.getByText("読み込み中")).toBeTruthy();
  });

  it("省いたときは size-4 で描き、className の大きさを足せる", () => {
    const { container, rerender } = render(<Spinner />);
    expect(container.querySelector("svg")!.getAttribute("class")).toContain("size-4");
    rerender(<Spinner className="size-6" />);
    const classes = container.querySelector("svg")!.getAttribute("class")!.split(" ");
    expect(classes).toContain("size-6");
    // 大きさを替えても、動きを減らす設定への対応は残す
    expect(classes).toContain("motion-reduce:animate-none");
  });
});
