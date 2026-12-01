import { render, screen } from "@testing-library/react";
import { FormSection } from "./FormSection.js";

describe("FormSection", () => {
  it("見出しを h2 で描き、中身をその後ろに置く", () => {
    render(
      <FormSection title="基本の情報">
        <input aria-label="タイトル" />
      </FormSection>,
    );
    const heading = screen.getByRole("heading", { level: 2, name: "基本の情報" });
    const input = screen.getByRole("textbox", { name: "タイトル" });
    expect(heading.compareDocumentPosition(input) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("level で見出しの階層を選ぶ", () => {
    render(<FormSection title="共有の設定" level={3}>中身</FormSection>);
    expect(screen.getByRole("heading", { level: 3, name: "共有の設定" })).toBeTruthy();
  });

  it("まとまりをランドマークにしない", () => {
    render(<FormSection title="基本の情報">中身</FormSection>);
    expect(screen.queryByRole("region")).toBeNull();
  });

  it("送信のボタンを持たない", () => {
    render(<FormSection title="基本の情報">中身</FormSection>);
    expect(screen.queryByRole("button")).toBeNull();
  });
});
