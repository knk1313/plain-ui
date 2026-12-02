import { render, screen } from "@testing-library/react";
import type { StatusVariant } from "../../lib/variant.js";
import { Badge } from "./Badge.js";

// 状態の色のくくりと、塗る面のクラス。neutral は状態を示さないので、muted の面で塗る
const surfaces: Record<StatusVariant, string> = {
  interactive: "bg-interactive-surface",
  danger: "bg-danger-surface",
  success: "bg-success-surface",
  warning: "bg-warning-surface",
  info: "bg-info-surface",
  inactive: "bg-inactive-surface",
  neutral: "bg-muted",
};

describe("Badge", () => {
  it("下書きのような目的に届いていない状態は、inactive の面で塗る", () => {
    render(<Badge variant="inactive">下書き</Badge>);
    expect(screen.getByText("下書き").className).toContain("bg-inactive-surface");
  });

  it("省いたときは neutral になる", () => {
    render(<Badge>新着</Badge>);
    expect(screen.getByText("新着").className).toContain("bg-muted");
  });

  it.each(Object.entries(surfaces) as [StatusVariant, string][])("%s は、そのくくりの面で塗り、文字をそのまま読ませる", (variant, surface) => {
    render(<Badge variant={variant}>共有中</Badge>);
    const badge = screen.getByText("共有中");
    expect(badge.className.split(" ")).toContain(surface);
    // 状態は色だけでなく、文字で伝える
    expect(badge.textContent).toBe("共有中");
  });

  it("状態を示すだけで、押せる役割もフォーカスも持たない", () => {
    render(<Badge variant="info">共有中</Badge>);
    const badge = screen.getByText("共有中");
    expect(badge.tagName).toBe("SPAN");
    expect(badge.hasAttribute("role")).toBe(false);
    expect(badge.hasAttribute("tabindex")).toBe(false);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("長い文言でも折り返さず、1つのまとまりのまま示す", () => {
    render(<Badge>レビュー待ちのドキュメントがあります</Badge>);
    expect(screen.getByText("レビュー待ちのドキュメントがあります").className).toContain("whitespace-nowrap");
  });
});
