import { createRef, forwardRef, type AnchorHTMLAttributes } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { Button } from "../button/Button.js";
import { LinkButton } from "./LinkButton.js";

// ルーターのリンク（Next.js の Link など）の代わり。受け取った props を <a> に渡す
const RouterLink = forwardRef<HTMLAnchorElement, AnchorHTMLAttributes<HTMLAnchorElement>>(function RouterLink(props, ref) {
  return <a ref={ref} data-router="" {...props} />;
});

describe("LinkButton", () => {
  it("href を持つリンクとして描き、ボタンにはしない", () => {
    render(<LinkButton href="/documents/new">ドキュメントを作成する</LinkButton>);
    const link = screen.getByRole("link", { name: "ドキュメントを作成する" });
    expect(link.getAttribute("href")).toBe("/documents/new");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("同じ variant と size なら、Button と同じクラスを付ける", () => {
    for (const variant of ["primary", "secondary", "ghost", "muted", "danger"] as const) {
      for (const size of ["sm", "md", "lg", "icon", "icon-sm"] as const) {
        const { unmount } = render(
          <>
            <Button variant={variant} size={size} aria-label="作成">作成</Button>
            <LinkButton href="/" variant={variant} size={size} aria-label="作成">作成</LinkButton>
          </>,
        );
        expect(screen.getByRole("link").className).toBe(screen.getByRole("button").className);
        unmount();
      }
    }
  });

  it("省いたときは secondary の md になる", () => {
    render(<LinkButton href="/">ゴミ箱</LinkButton>);
    const { className } = screen.getByRole("link");
    expect(className).toContain("bg-secondary");
    expect(className).toContain("min-h-11");
  });

  it("文字を text-trim の span で包む", () => {
    render(<LinkButton href="/">ゴミ箱</LinkButton>);
    expect(screen.getByText("ゴミ箱").className).toBe("text-trim");
  });

  it("asChild のときは、子要素のリンクに見た目、props、ref を渡し、<a> を重ねない", () => {
    const ref = createRef<HTMLAnchorElement>();
    render(
      <LinkButton asChild variant="primary" ref={ref} aria-describedby="hint">
        <RouterLink href="/documents/new" className="w-full">ドキュメントを作成する</RouterLink>
      </LinkButton>,
    );
    const link = screen.getByRole("link", { name: "ドキュメントを作成する" });
    expect(link.hasAttribute("data-router")).toBe(true);
    expect(link.getAttribute("href")).toBe("/documents/new");
    expect(link.getAttribute("aria-describedby")).toBe("hint");
    expect(link.className).toContain("bg-primary");
    expect(link.className).toContain("w-full");
    expect(link.querySelector("a")).toBeNull();
    expect(ref.current).toBe(link);
    expect(screen.getByText("ドキュメントを作成する").className).toBe("text-trim");
  });

  it("asChild のときは、子要素の onClick と部品の onClick の両方を呼び、子要素の ref も保つ", () => {
    const calls: string[] = [];
    const childRef = createRef<HTMLAnchorElement>();
    render(
      <LinkButton asChild onClick={() => calls.push("部品")}>
        <RouterLink href="/" ref={childRef} onClick={e => { e.preventDefault(); calls.push("子"); }}>ゴミ箱</RouterLink>
      </LinkButton>,
    );
    fireEvent.click(screen.getByRole("link"));
    expect(calls).toEqual(["子", "部品"]);
    expect(childRef.current).toBe(screen.getByRole("link"));
  });

  it("size=icon で名前がないときは、1回だけ知らせる", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = render(<LinkButton href="/" size="icon">+</LinkButton>);
    rerender(<LinkButton href="/" size="icon">+</LinkButton>);
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  it.each([
    ["primary", "bg-primary"],
    ["secondary", "bg-secondary"],
    ["ghost", "text-foreground"],
    ["muted", "text-muted-foreground"],
    ["danger", "text-danger-text"],
  ] as const)("variant=%s は、名前の付いたリンクとして見つかり、%s で描く", (variant, expected) => {
    render(
      <LinkButton href="/documents/new" variant={variant}>
        ドキュメントを作成する
      </LinkButton>,
    );
    const link = screen.getByRole("link", { name: "ドキュメントを作成する" });
    expect(link.className.split(" ")).toContain(expected);
  });

  it.each(["sm", "md", "lg", "icon", "icon-sm"] as const)("size=%s でも、押せる範囲を44px以上にし、Tab で止まる", size => {
    render(
      <LinkButton href="/documents/new" size={size} aria-label="ドキュメントを作成する">
        作成
      </LinkButton>,
    );
    const link = screen.getByRole("link", { name: "ドキュメントを作成する" });
    expect(link.className).toMatch(/min-h-11|min-h-12|size-11|h-8 .*after:-inset-y-1\.5|size-8 .*after:-inset-1\.5/);
    link.focus();
    expect(document.activeElement).toBe(link);
    expect(link.className).toContain("focus-visible:ring-2");
  });

  it("名前の長い文言は、折り返さずに1行で描く", () => {
    render(<LinkButton href="/">ワークスペースのメンバーをまとめて招待する</LinkButton>);
    expect(screen.getByRole("link").className).toContain("whitespace-nowrap");
  });
});
