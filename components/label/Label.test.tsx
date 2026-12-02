import { render, screen } from "@testing-library/react";
import { Label } from "./Label.js";

describe("Label", () => {
  it("必須の項目は、記号ではなく文字で示す", () => {
    render(<Label htmlFor="title" required>タイトル</Label>);
    expect(screen.getByText("（必須）")).toBeTruthy();
  });

  it("htmlFor で入力欄と結び、ラベルの文字を入力欄の名前にする", () => {
    render(
      <>
        <Label htmlFor="title">タイトル</Label>
        <input id="title" />
      </>,
    );
    expect(screen.getByRole("textbox", { name: "タイトル" })).toBeTruthy();
  });

  it("required のときは、「（必須）」まで入力欄の名前に含め、* は使わない", () => {
    render(
      <>
        <Label htmlFor="title" required>
          タイトル
        </Label>
        <input id="title" />
      </>,
    );
    expect(screen.getByRole("textbox", { name: "タイトル（必須）" })).toBeTruthy();
    expect(screen.getByText(/タイトル/).textContent).not.toContain("*");
  });

  it("required を省いたときは、「（必須）」を出さない", () => {
    render(<Label htmlFor="title">タイトル</Label>);
    expect(screen.queryByText("（必須）")).toBeNull();
  });
});
