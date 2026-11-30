import { render, screen } from "@testing-library/react";
import { Separator } from "./Separator.js";

describe("Separator", () => {
  it("省いたときは横の飾りの線にし、読み上げから外す", () => {
    const { container } = render(<Separator />);
    const el = container.firstElementChild!;
    expect(el.tagName).toBe("HR");
    expect(el.getAttribute("aria-hidden")).toBe("true");
    expect(el.className).toContain("border-t");
    expect(screen.queryByRole("separator")).toBeNull();
  });

  it("decorative を false にすると、区切りを separator として伝える", () => {
    render(<Separator decorative={false} />);
    const el = screen.getByRole("separator");
    expect(el.getAttribute("aria-hidden")).toBeNull();
    expect(el.getAttribute("aria-orientation")).toBeNull();
  });

  it("縦の線は左の枠線で描き、意味のある区切りなら向きを伝える", () => {
    render(<Separator orientation="vertical" decorative={false} />);
    const el = screen.getByRole("separator");
    expect(el.getAttribute("aria-orientation")).toBe("vertical");
    expect(el.className).toContain("border-l");
    expect(el.className).toContain("self-stretch");
  });

  it("縦の飾りの線には、向きを付けない", () => {
    const { container } = render(<Separator orientation="vertical" />);
    const el = container.firstElementChild!;
    expect(el.getAttribute("aria-hidden")).toBe("true");
    expect(el.getAttribute("aria-orientation")).toBeNull();
  });
});
