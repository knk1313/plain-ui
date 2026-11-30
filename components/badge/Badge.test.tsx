import { render, screen } from "@testing-library/react";
import { Badge } from "./Badge.js";

describe("Badge", () => {
  it("下書きのような目的に届いていない状態は、inactive の面で塗る", () => {
    render(<Badge variant="inactive">下書き</Badge>);
    expect(screen.getByText("下書き").className).toContain("bg-inactive-surface");
  });

  it("省いたときは neutral になる", () => {
    render(<Badge>新着</Badge>);
    expect(screen.getByText("新着").className).toContain("bg-muted");
  });
});
