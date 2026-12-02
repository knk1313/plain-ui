import { forwardRef, type AnchorHTMLAttributes } from "react";
import { render, screen } from "@testing-library/react";
import { TextLink } from "./TextLink.js";

const RouterLink = forwardRef<HTMLAnchorElement, AnchorHTMLAttributes<HTMLAnchorElement>>(function RouterLink(props, ref) {
  return <a ref={ref} data-router="" {...props} />;
});

describe("TextLink", () => {
  it("interactive の色、下線、訪問済みの色を付ける", () => {
    render(<TextLink href="/help/share">共有の設定について</TextLink>);
    const link = screen.getByRole("link", { name: "共有の設定について" });
    expect(link.getAttribute("href")).toBe("/help/share");
    const classes = link.className.split(" ");
    expect(classes).toContain("text-interactive-text");
    expect(classes).toContain("underline");
    expect(classes).toContain("visited:text-interactive-visited");
  });

  it("external でないときは、新しいタブで開かず、印も付けない", () => {
    render(<TextLink href="/help/share">共有の設定について</TextLink>);
    const link = screen.getByRole("link");
    expect(link.hasAttribute("target")).toBe(false);
    expect(link.querySelector("svg")).toBeNull();
  });

  it("external のときは、新しいタブで開き、印のアイコンと読み上げの文言を付ける", () => {
    render(<TextLink href="https://example.com/" external>Plain UIのリポジトリ</TextLink>);
    const link = screen.getByRole("link", { name: "Plain UIのリポジトリ（新しいタブで開く）" });
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
    expect(link.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
  });

  it("asChild のときは、子要素のリンクに見た目を渡し、external の印を子要素の中に置く", () => {
    render(
      <p>
        詳しくは<TextLink asChild external><RouterLink href="https://example.com/">Plain UIのリポジトリ</RouterLink></TextLink>を見る。
      </p>,
    );
    const link = screen.getByRole("link", { name: "Plain UIのリポジトリ（新しいタブで開く）" });
    expect(link.hasAttribute("data-router")).toBe(true);
    expect(link.className).toContain("text-interactive-text");
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.querySelector("a")).toBeNull();
  });

  it("キーボードでフォーカスでき、フォーカスの輪を出す", () => {
    render(<TextLink href="/help/share">共有の設定について</TextLink>);
    const link = screen.getByRole("link", { name: "共有の設定について" });
    link.focus();
    expect(document.activeElement).toBe(link);
    expect(link.className).toContain("focus-visible:ring-2");
  });

  it("文字の大きさを決めず、周りの本文に合わせる。押せる範囲も広げない", () => {
    render(<TextLink href="/help/share">共有の設定について</TextLink>);
    const { className } = screen.getByRole("link");
    expect(className).not.toMatch(/(^| )text-(xs|sm|base|lg)( |$)/);
    expect(className).not.toContain("min-h-11");
  });

  it("asChild で external を付けないときは、新しいタブで開かず、読み上げの文言も足さない", () => {
    render(
      <TextLink asChild>
        <RouterLink href="/trash">ゴミ箱</RouterLink>
      </TextLink>,
    );
    const link = screen.getByRole("link", { name: "ゴミ箱" });
    expect(link.hasAttribute("target")).toBe(false);
    expect(link.querySelector("svg")).toBeNull();
  });
});
