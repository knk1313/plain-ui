import { render } from "@testing-library/react";
import { Skeleton } from "./Skeleton.js";

describe("Skeleton", () => {
  it("読み上げから外し、渡した大きさで描く", () => {
    const { container } = render(<Skeleton className="h-4 w-48" />);
    const el = container.firstElementChild!;
    expect(el.getAttribute("aria-hidden")).toBe("true");
    expect(el.className).toContain("w-48");
  });
});
