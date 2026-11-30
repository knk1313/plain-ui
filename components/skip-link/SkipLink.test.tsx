import { render, screen } from "@testing-library/react";
import { SkipLink } from "./SkipLink.js";

describe("SkipLink", () => {
  it("「本文へ移動」という名前のリンクで、渡した移動先を指す", () => {
    render(<SkipLink href="#main" />);
    const link = screen.getByRole("link", { name: "本文へ移動" });
    expect(link.getAttribute("href")).toBe("#main");
  });

  it("ふだんは見えず、フォーカスしたときだけ見える", () => {
    render(<SkipLink href="#main" />);
    const { className } = screen.getByRole("link", { name: "本文へ移動" });
    expect(className).toContain("sr-only");
    expect(className).toContain("focus:not-sr-only");
  });
});
