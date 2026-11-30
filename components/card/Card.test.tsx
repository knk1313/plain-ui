import { render, screen } from "@testing-library/react";
import { Card } from "./Card.js";

describe("Card", () => {
  it("枠線と card の面で描き、影は付けない", () => {
    render(<Card>中身</Card>);
    const { className } = screen.getByText("中身");
    expect(className).toContain("bg-card");
    expect(className).not.toContain("shadow");
  });
});
