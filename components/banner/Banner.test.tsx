import { render, screen } from "@testing-library/react";
import { Banner } from "./Banner.js";

describe("Banner", () => {
  it("エラーは alert、それ以外は status で伝える", () => {
    const { unmount } = render(<Banner variant="danger">アップロードできませんでした。</Banner>);
    expect(screen.getByRole("alert").className).toContain("bg-danger-surface");
    unmount();
    render(<Banner variant="warning">容量が残りわずかです。</Banner>);
    expect(screen.getByRole("status").className).toContain("bg-warning-surface");
  });

  it("色だけでなく、アイコンでも示す", () => {
    const { container } = render(<Banner variant="warning">容量が残りわずかです。</Banner>);
    expect(container.querySelector("svg")).toBeTruthy();
  });
});
