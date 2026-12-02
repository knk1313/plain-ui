import { fireEvent, render, screen } from "@testing-library/react";
import { SkipLink } from "./SkipLink.js";

describe("SkipLink", () => {
  it("「本文へ移動」という名前のリンクで、渡した移動先を指す", () => {
    render(<SkipLink href="#main" />);
    const link = screen.getByRole("link", { name: "本文へ移動" });
    expect(link.getAttribute("href")).toBe("#main");
  });

  it("ふだんは見えず、フォーカスしたときだけ見える", () => {
    render(<SkipLink href="#main" />);
    const { className } = screen.getByRole("link", { name: "本文へ移動" });
    expect(className).toContain("sr-only");
    expect(className).toContain("focus:not-sr-only");
  });

  it("見えないときも、Tab で最初にフォーカスでき、フォーカスの輪を出す", () => {
    render(
      <>
        <SkipLink href="#main" />
        <a href="/documents">ドキュメント</a>
      </>,
    );
    const link = screen.getByRole("link", { name: "本文へ移動" });
    // sr-only で見えなくしても、tabindex で外さないので Tab の順に入る
    expect(link.hasAttribute("tabindex")).toBe(false);
    expect(document.querySelectorAll("a[href]")[0]).toBe(link);
    link.focus();
    expect(document.activeElement).toBe(link);
    expect(link.className).toContain("focus-visible:ring-2");
  });

  it("フォーカスしたときは、固定のヘッダーより手前の左上に出す", () => {
    render(<SkipLink href="#main" />);
    const classes = screen.getByRole("link", { name: "本文へ移動" }).className.split(" ");
    expect(classes).toContain("focus:fixed");
    expect(classes).toContain("focus:z-50");
  });

  it("onClick を渡すと、移動を止めて本文にフォーカスを移せる", () => {
    render(
      <>
        <SkipLink
          href="#main"
          onClick={event => {
            event.preventDefault();
            document.getElementById("main")?.focus();
          }}
        />
        <main id="main" tabIndex={-1}>
          本文
        </main>
      </>,
    );
    const link = screen.getByRole("link", { name: "本文へ移動" });
    link.focus();
    const event = fireEvent.click(link);
    // fireEvent は preventDefault されたときに false を返す
    expect(event).toBe(false);
    expect(document.activeElement).toBe(screen.getByRole("main"));
  });
});
