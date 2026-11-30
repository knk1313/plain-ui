import { render, screen } from "@testing-library/react";
import { Breadcrumb } from "./Breadcrumb.js";

describe("Breadcrumb", () => {
  it("末尾を今のページとして示し、それより前をリンクにする", () => {
    render(<Breadcrumb items={[{ label: "ドキュメント", href: "/documents" }, { label: "週次の定例の議事録" }]} />);
    expect(screen.getByRole("navigation", { name: "パンくずリスト" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "ドキュメント" }).getAttribute("href")).toBe("/documents");
    expect(screen.getByText("週次の定例の議事録").getAttribute("aria-current")).toBe("page");
  });
});
