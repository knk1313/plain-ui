import { fireEvent, render, screen } from "@testing-library/react";
import { Avatar } from "./Avatar.js";

describe("Avatar", () => {
  it("画像があるときは、名前を代替テキストにして画像を出す", () => {
    render(<Avatar name="山田 太郎" src="/yamada.png" />);
    expect(screen.getByRole("img", { name: "山田 太郎" }).tagName).toBe("IMG");
  });

  it("画像を読み込めないときは、頭文字に切り替え、名前で読み上げる", () => {
    render(<Avatar name="山田 太郎" src="/broken.png" />);
    fireEvent.error(screen.getByRole("img"));
    const avatar = screen.getByRole("img", { name: "山田 太郎" });
    expect(avatar.tagName).toBe("SPAN");
    expect(avatar.textContent).toBe("山");
  });

  it("src が変わったら、もう一度画像を試す", () => {
    const { rerender } = render(<Avatar name="山田 太郎" src="/broken.png" />);
    fireEvent.error(screen.getByRole("img"));
    rerender(<Avatar name="山田 太郎" src="/yamada.png" />);
    expect(screen.getByRole("img").tagName).toBe("IMG");
  });

  it("日本語の名前は、先頭の1文字を頭文字にする", () => {
    render(<Avatar name="さとう はなこ" />);
    expect(screen.getByRole("img", { name: "さとう はなこ" }).textContent).toBe("さ");
  });

  it("日本語でない名前は、最初の語と最後の語の1文字目を大文字にする", () => {
    render(<Avatar name="taro van yamada" />);
    expect(screen.getByRole("img", { name: "taro van yamada" }).textContent).toBe("TY");
  });

  it("1語の名前は、1文字目だけを頭文字にする", () => {
    render(<Avatar name="Plain" />);
    expect(screen.getByRole("img", { name: "Plain" }).textContent).toBe("P");
  });

  it("decorative のときは、画像も頭文字も読み上げから外す", () => {
    const { container } = render(
      <>
        <Avatar name="山田 太郎" src="/yamada.png" decorative />
        <Avatar name="山田 太郎" decorative />
      </>,
    );
    expect(screen.queryByRole("img")).toBeNull();
    expect(container.querySelector("img")?.getAttribute("alt")).toBe("");
    expect(container.querySelectorAll("[aria-hidden='true']").length).toBeGreaterThanOrEqual(2);
  });

  it("名前が空白だけのときは、頭文字の代わりに人のアイコンを出す", () => {
    const { container } = render(<Avatar name="  " />);
    expect(container.querySelector("svg")).not.toBeNull();
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("大きさは sm 24px、md 32px、lg 40px の段階で選び、省いたときは md にする", () => {
    const { container } = render(
      <>
        <Avatar name="A" size="sm" />
        <Avatar name="B" />
        <Avatar name="C" size="lg" />
      </>,
    );
    const [sm, md, lg] = Array.from(container.children);
    expect(sm.className).toContain("size-6");
    expect(md.className).toContain("size-8");
    expect(lg.className).toContain("size-10");
    expect(md.className).toContain("rounded-full");
    expect(md.className).toContain("bg-muted");
  });
});
