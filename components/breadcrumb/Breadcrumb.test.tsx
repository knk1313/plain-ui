import { render, screen } from "@testing-library/react";
import { Breadcrumb } from "./Breadcrumb.js";

describe("Breadcrumb", () => {
  it("末尾を今のページとして示し、それより前をリンクにする", () => {
    render(<Breadcrumb items={[{ label: "ドキュメント", href: "/documents" }, { label: "週次の定例の議事録" }]} />);
    expect(screen.getByRole("navigation", { name: "パンくずリスト" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "ドキュメント" }).getAttribute("href")).toBe("/documents");
    expect(screen.getByText("週次の定例の議事録").getAttribute("aria-current")).toBe("page");
  });

  it("項目を順に並べた一覧にし、今のページは末尾の1つだけにする", () => {
    render(
      <Breadcrumb
        items={[
          { label: "ワークスペース", href: "/workspace" },
          { label: "メンバー", href: "/workspace/members" },
          { label: "メンバーの招待" },
        ]}
      />,
    );
    const items = screen.getAllByRole("listitem");
    expect(items.map(item => item.textContent)).toEqual(["ワークスペース", "メンバー", "メンバーの招待"]);
    expect(screen.getAllByRole("link").map(link => link.textContent)).toEqual(["ワークスペース", "メンバー"]);
    // aria-current は末尾の項目だけに付ける
    const current = document.querySelectorAll("[aria-current]");
    expect(current).toHaveLength(1);
    expect(current[0]!.textContent).toBe("メンバーの招待");
  });

  it("末尾は href を渡してもリンクにせず、今のページをもう一度開かせない", () => {
    render(<Breadcrumb items={[{ label: "ドキュメント", href: "/documents" }, { label: "議事録", href: "/documents/1" }]} />);
    expect(screen.queryByRole("link", { name: "議事録" })).toBeNull();
    expect(screen.getByText("議事録").getAttribute("aria-current")).toBe("page");
  });

  it("途中の項目に href がなければ、リンクにも今のページにもしない", () => {
    render(<Breadcrumb items={[{ label: "ワークスペース" }, { label: "メンバー" }]} />);
    expect(screen.queryAllByRole("link")).toHaveLength(0);
    expect(screen.getByText("ワークスペース").hasAttribute("aria-current")).toBe(false);
  });

  it("区切りのアイコンは項目の間にだけ置き、読み上げから外す", () => {
    const { container } = render(
      <Breadcrumb items={[{ label: "ワークスペース", href: "/w" }, { label: "メンバー", href: "/m" }, { label: "招待" }]} />,
    );
    const icons = container.querySelectorAll("svg");
    expect(icons).toHaveLength(2);
    for (const icon of icons) expect(icon.getAttribute("aria-hidden")).toBe("true");
  });

  it("1つだけなら、区切りもリンクも置かず、今のページとして示す", () => {
    const { container } = render(<Breadcrumb items={[{ label: "ホーム" }]} />);
    expect(container.querySelectorAll("svg")).toHaveLength(0);
    expect(screen.queryAllByRole("link")).toHaveLength(0);
    expect(screen.getByText("ホーム").getAttribute("aria-current")).toBe("page");
  });

  it("前の項目のリンクは、キーボードでフォーカスでき、フォーカスの輪を出す", () => {
    render(<Breadcrumb items={[{ label: "ドキュメント", href: "/documents" }, { label: "議事録" }]} />);
    const link = screen.getByRole("link", { name: "ドキュメント" });
    link.focus();
    expect(document.activeElement).toBe(link);
    expect(link.className).toContain("focus-visible:ring-2");
  });
});
