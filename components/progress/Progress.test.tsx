import { render, screen } from "@testing-library/react";
import { Progress } from "./index.js";
import { Label } from "../label/index.js";

const bar = (name: string) => screen.getByRole("progressbar", { name });

describe("Progress", () => {
  afterEach(() => vi.restoreAllMocks());

  it("ネイティブの <progress> で、値と全体の量を属性で伝える。max は省くと100", () => {
    const { rerender } = render(<Progress value={40} aria-label="アップロードの進み具合" />);
    expect(bar("アップロードの進み具合").tagName).toBe("PROGRESS");
    expect(bar("アップロードの進み具合").getAttribute("value")).toBe("40");
    expect(bar("アップロードの進み具合").getAttribute("max")).toBe("100");
    rerender(<Progress value={3} max={12} aria-label="アップロードの進み具合" />);
    expect(bar("アップロードの進み具合").getAttribute("value")).toBe("3");
    expect(bar("アップロードの進み具合").getAttribute("max")).toBe("12");
  });

  it("value を省くと、value の属性を付けず、値なしにする", () => {
    render(<Progress aria-label="書き出しの準備" />);
    expect(bar("書き出しの準備").hasAttribute("value")).toBe(false);
    expect(bar("書き出しの準備").matches(":indeterminate")).toBe(true);
  });

  it("<Label htmlFor> で名前が付き、名前があれば知らせない", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <>
        <Label htmlFor="upload">報告書.pdf をアップロード中</Label>
        <Progress id="upload" value={10} />
      </>,
    );
    expect(bar("報告書.pdf をアップロード中")).toBeTruthy();
    expect(warn).not.toHaveBeenCalled();
  });

  it("名前がないと、開発時に1回だけ知らせる", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = render(<Progress value={10} />);
    rerender(<Progress value={20} />);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("showValue で割合の文字を出し、読み上げからは外す。範囲の外の値は端に寄せる", () => {
    const { container, rerender } = render(<Progress value={1} max={3} showValue aria-label="取り込み" />);
    const text = () => container.querySelector("span");
    expect(text()?.textContent).toBe("33%");
    expect(text()?.getAttribute("aria-hidden")).toBe("true");
    rerender(<Progress value={150} showValue aria-label="取り込み" />);
    expect(text()?.textContent).toBe("100%");
    rerender(<Progress value={-5} showValue aria-label="取り込み" />);
    expect(text()?.textContent).toBe("0%");
  });

  it("値なしでは、showValue でも文字を出さない", () => {
    const { container } = render(<Progress showValue aria-label="取り込み" />);
    expect(container.querySelector("span")).toBeNull();
  });

  it("値なしの明滅は、動きを減らす設定では止める", () => {
    render(<Progress aria-label="取り込み" />);
    const className = bar("取り込み").getAttribute("class") ?? "";
    expect(className).toContain("indeterminate:animate-pulse");
    expect(className).toContain("motion-reduce:animate-none");
  });

  it("className は外側の要素に付け、棒の見た目は変えない", () => {
    const { container } = render(<Progress value={10} aria-label="取り込み" className="mt-4" />);
    expect((container.firstElementChild as HTMLElement).className).toContain("mt-4");
    expect(bar("取り込み").getAttribute("class")).not.toContain("mt-4");
  });
});
