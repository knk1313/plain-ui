import { render, screen } from "@testing-library/react";
import { Label } from "./Label.js";

describe("Label", () => {
  it("必須の項目は、記号ではなく文字で示す", () => {
    render(<Label htmlFor="title" required>タイトル</Label>);
    expect(screen.getByText("（必須）")).toBeTruthy();
  });
});
