import { render, screen } from "@testing-library/react";
import type { StatusVariant } from "../../lib/variant.js";
import { Banner } from "./Banner.js";

// 状態の色のくくりと、塗る面、アイコンの色のクラス
const variants: Record<StatusVariant, { surface: string; icon: string }> = {
  interactive: { surface: "bg-interactive-surface", icon: "text-interactive-surface-icon" },
  danger: { surface: "bg-danger-surface", icon: "text-danger-surface-icon" },
  success: { surface: "bg-success-surface", icon: "text-success-surface-icon" },
  warning: { surface: "bg-warning-surface", icon: "text-warning-surface-icon" },
  info: { surface: "bg-info-surface", icon: "text-info-surface-icon" },
  inactive: { surface: "bg-inactive-surface", icon: "text-inactive-surface-icon" },
  neutral: { surface: "bg-muted", icon: "text-icon" },
};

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

  it.each(Object.entries(variants) as [StatusVariant, { surface: string; icon: string }][])(
    "%s は、そのくくりの面とアイコンの色で描き、役割で読み上げる",
    (variant, { surface, icon }) => {
      render(<Banner variant={variant}>容量が残りわずかです。</Banner>);
      // danger だけが割り込んで読み上げる alert、ほかは割り込まない status
      const banner = screen.getByRole(variant === "danger" ? "alert" : "status");
      expect(banner.className.split(" ")).toContain(surface);
      expect(banner.textContent).toBe("容量が残りわずかです。");
      const svg = banner.querySelector("svg")!;
      expect(svg.getAttribute("class")).toContain(icon);
      // アイコンは読み上げから外し、文だけを読ませる
      expect(svg.getAttribute("aria-hidden")).toBe("true");
    },
  );

  it("省いたときは info になり、status で伝える", () => {
    render(<Banner>新しい版を公開しました。</Banner>);
    expect(screen.getByRole("status").className).toContain("bg-info-surface");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("段落をいくつ入れても、アイコンは1つだけにする", () => {
    const { container } = render(
      <Banner variant="warning">
        <p>容量が残りわずかです。</p>
        <p>不要なドキュメントをゴミ箱に移動してください。</p>
      </Banner>,
    );
    expect(container.querySelectorAll("svg")).toHaveLength(1);
    expect(screen.getByRole("status").querySelectorAll("p")).toHaveLength(2);
  });
});
