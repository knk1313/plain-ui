import { fireEvent, render, screen } from "@testing-library/react";
import { WebSearchResults } from "./WebSearchResults.js";

const results = [
  { title: "メーターの使い方", url: "https://example.com/docs/meter", site: "Plain UI のドキュメント" },
  { title: "meter 要素", url: "https://example.org/html/meter", site: "example.org" },
];

describe("WebSearchResults", () => {
  it("既定はたたみ、閉じた行に件数を書く", () => {
    const { container } = render(<WebSearchResults queries={["メーター"]} results={results} />);
    const details = container.querySelector("details")!;
    expect(details.open).toBe(false);
    expect(container.querySelector("summary")!.textContent).toBe("ウェブを検索し、2件のページを見つけました");
    fireEvent.click(container.querySelector("summary")!);
    expect(details.open).toBe(true);
  });

  it("検索した言葉と、見つけたページの題とサイトの名前を並べる", () => {
    render(<WebSearchResults queries={["メーター", "meter 要素"]} results={results} />);
    expect(screen.getByText("「メーター」")).toBeTruthy();
    expect(screen.getByText("「meter 要素」")).toBeTruthy();
    expect(screen.getByText("Plain UI のドキュメント")).toBeTruthy();
    expect(screen.getByText("example.org")).toBeTruthy();
  });

  it("ページの題を、新しいタブで開くリンクにする", () => {
    render(<WebSearchResults queries={["メーター"]} results={results} />);
    const link = screen.getByRole("link", { name: /メーターの使い方/ });
    expect(link.getAttribute("href")).toBe("https://example.com/docs/meter");
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toContain("noopener");
    expect(link.textContent).toContain("（新しいタブで開く）");
  });

  it("検索している間は、スピナーと文字で示す", () => {
    const { container } = render(<WebSearchResults queries={["メーター"]} results={[]} searching />);
    expect(container.querySelector("summary")!.textContent).toBe("ウェブを検索しています");
    expect(container.querySelector(".animate-spin")).not.toBeNull();
  });

  it("見つからなかったときは、そう書き、ページの一覧を出さない", () => {
    const { container } = render(<WebSearchResults queries={["メーター"]} results={[]} />);
    expect(container.querySelector("summary")!.textContent).toBe("ウェブを検索しましたが、ページは見つかりませんでした");
    expect(container.querySelector("ol")).toBeNull();
  });
});
