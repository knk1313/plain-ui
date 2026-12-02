import { render, screen } from "@testing-library/react";
import { Skeleton } from "./Skeleton.js";

describe("Skeleton", () => {
  it("読み上げから外し、渡した大きさで描く", () => {
    const { container } = render(<Skeleton className="h-4 w-48" />);
    const el = container.firstElementChild!;
    expect(el.getAttribute("aria-hidden")).toBe("true");
    expect(el.className).toContain("w-48");
  });

  it("bg-muted の面で描き、役割も名前も持たない", () => {
    const { container } = render(<Skeleton className="h-4 w-48" />);
    const el = container.firstElementChild!;
    expect(el.className).toContain("bg-muted");
    expect(el.hasAttribute("role")).toBe(false);
    expect(el.textContent).toBe("");
  });

  it("並べても読み上げには出ず、読み込み中は親の aria-busy で伝える", () => {
    render(
      <ul aria-busy="true" aria-label="ドキュメント">
        <li>
          <Skeleton className="h-4 w-48" />
        </li>
        <li>
          <Skeleton className="h-4 w-64" />
        </li>
      </ul>,
    );
    const list = screen.getByRole("list", { name: "ドキュメント" });
    expect(list.getAttribute("aria-busy")).toBe("true");
    // 中の Skeleton は、すべて aria-hidden で読み上げから外れている
    expect(list.querySelectorAll('[aria-hidden="true"]')).toHaveLength(2);
  });
});
