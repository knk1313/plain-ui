import { render, screen } from "@testing-library/react";
import { Pagination, type PaginationLinkProps } from "./Pagination.js";

const href = (page: number) => (page === 1 ? "/documents" : `/documents?page=${page}`);

// 番号のリンクの文言を、並んだ順に取り出す（「前へ」「次へ」を除く）
function numbers() {
  const nav = screen.getByRole("navigation", { name: "ページ送り" });
  // 「…」は読み上げから隠しているので、役割ではなく要素で取り出す
  return [...nav.querySelectorAll("li")]
    .map(li => li.textContent ?? "")
    .filter(text => /^[\d,…]+$/.test(text));
}

describe("Pagination", () => {
  it("最初、最後、今の前後1ページと「…」を出す", () => {
    render(<Pagination page={5} pageCount={20} href={href} />);
    expect(numbers()).toEqual(["1", "…", "4", "5", "6", "…", "20"]);
  });

  it("間が1ページだけのときは「…」にせず、そのページを出す", () => {
    render(<Pagination page={4} pageCount={20} href={href} />);
    expect(numbers()).toEqual(["1", "2", "3", "4", "5", "…", "20"]);
  });

  it("今のページを aria-current で示し、ページの移動をリンクにする", () => {
    render(<Pagination page={5} pageCount={20} href={href} />);
    expect(screen.getByRole("link", { name: "5" }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("link", { name: "4" }).getAttribute("aria-current")).toBeNull();
    expect(screen.getByRole("link", { name: "前のページ" }).getAttribute("href")).toBe("/documents?page=4");
    expect(screen.getByRole("link", { name: "次のページ" }).getAttribute("href")).toBe("/documents?page=6");
    expect(screen.getByRole("link", { name: "1" }).getAttribute("href")).toBe("/documents");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("狭い入れ物で見せる「5 / 20」を、読み上げでは文で伝える", () => {
    render(<Pagination page={5} pageCount={20} href={href} />);
    expect(screen.getByText("5 / 20").getAttribute("aria-hidden")).toBe("true");
    expect(screen.getByText("20ページ中 5ページ目")).toBeTruthy();
  });

  it("見せる文字は「前へ」「次へ」にし、読み上げでは「前のページ」「次のページ」と伝える", () => {
    render(<Pagination page={5} pageCount={20} href={href} />);
    const prev = screen.getByRole("link", { name: "前のページ" });
    expect(prev.textContent).toContain("前へ");
    expect(screen.getByText("前へ").getAttribute("aria-hidden")).toBe("true");
    expect(screen.getByText("次へ").getAttribute("aria-hidden")).toBe("true");
  });

  it("番号は画面の幅ではなく、入れ物の幅で出し分ける", () => {
    render(<Pagination page={5} pageCount={20} href={href} />);
    const nav = screen.getByRole("navigation", { name: "ページ送り" });
    const classes = [...nav.querySelectorAll("ul, li")].map(el => el.className).join(" ");
    expect(classes).toContain("@3xl:");
    expect(classes).not.toMatch(/(^|\s)md:/);
  });

  it("最初のページでは「前へ」を、最後のページでは「次へ」を押せなくする", () => {
    const { rerender } = render(<Pagination page={1} pageCount={20} href={href} />);
    const prev = screen.getByRole("link", { name: "前のページ" });
    expect(prev.getAttribute("aria-disabled")).toBe("true");
    expect(prev.hasAttribute("href")).toBe(false);
    rerender(<Pagination page={20} pageCount={20} href={href} />);
    expect(screen.getByRole("link", { name: "次のページ" }).getAttribute("aria-disabled")).toBe("true");
  });

  it("全体が1ページなら何も描かない", () => {
    const { container } = render(<Pagination page={1} pageCount={1} href={href} />);
    expect(container.innerHTML).toBe("");
  });

  it("ページの番号を3桁で区切る", () => {
    render(<Pagination page={1000} pageCount={1200} href={href} />);
    expect(numbers()).toEqual(["1", "…", "999", "1,000", "1,001", "…", "1,200"]);
  });

  it("renderLink を渡すと、ルーターのリンクで描く", () => {
    const renderLink = ({ href, ...props }: PaginationLinkProps) => <a data-router="" href={`#${href}`} {...props} />;
    render(<Pagination page={2} pageCount={3} href={href} renderLink={renderLink} />);
    const links = screen.getAllByRole("link").filter(link => link.hasAttribute("href"));
    expect(links.every(link => link.hasAttribute("data-router"))).toBe(true);
    expect(screen.getByRole("link", { name: "2" }).getAttribute("aria-current")).toBe("page");
  });

  it("全体のページ数が0以下でも、何も描かない", () => {
    const { container, rerender } = render(<Pagination page={1} pageCount={0} href={href} />);
    expect(container.innerHTML).toBe("");
    rerender(<Pagination page={1} pageCount={-3} href={href} />);
    expect(container.innerHTML).toBe("");
  });

  it("今のページが範囲の外のときは、最初か最後のページに寄せて、aria-current を1つだけ付ける", () => {
    const { container, rerender } = render(<Pagination page={99} pageCount={5} href={href} />);
    const current = () => [...container.querySelectorAll("[aria-current='page']")].map(element => element.textContent);
    expect(current()).toEqual(["5"]);
    rerender(<Pagination page={0} pageCount={5} href={href} />);
    expect(current()).toEqual(["1"]);
  });

  it("全体が2ページなら、「…」を出さず、2つの番号を並べる", () => {
    render(<Pagination page={1} pageCount={2} href={href} />);
    expect(numbers()).toEqual(["1", "2"]);
  });

  it("ページ数がとても多くても、出すリンクは番号5つ以内と「前へ」「次へ」だけにする", () => {
    render(<Pagination page={500000} pageCount={1000000} href={href} />);
    expect(screen.getAllByRole("link").filter(link => link.hasAttribute("href"))).toHaveLength(7);
    expect(screen.getByRole("link", { name: "500,000" }).getAttribute("aria-current")).toBe("page");
  });
});
