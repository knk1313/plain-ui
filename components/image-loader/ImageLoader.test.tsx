import { render, screen } from "@testing-library/react";
import { ImageLoader } from "./ImageLoader.js";

describe("ImageLoader", () => {
  it("文言を名前にしたプログレスで、進んだ割合を示す", () => {
    render(<ImageLoader progress={40} />);
    const bar = screen.getByRole("progressbar", { name: "画像を生成しています" });
    expect(bar.getAttribute("value")).toBe("40");
    expect(screen.getByText("40%")).toBeTruthy();
  });

  it("割合を省くと、値なしのプログレスにし、割合を出さない", () => {
    render(<ImageLoader label="生成の準備をしています" />);
    const bar = screen.getByRole("progressbar", { name: "生成の準備をしています" });
    expect(bar.hasAttribute("value")).toBe(false);
    expect(screen.queryByText(/%$/)).toBeNull();
  });

  it("見える文言は読み上げから外し、プログレスの名前で1回だけ読ませる", () => {
    render(<ImageLoader progress={10} />);
    expect(screen.getByText("画像を生成しています").getAttribute("aria-hidden")).toBe("true");
  });

  it("Skeleton の面を敷き、大きさは className で受け取る", () => {
    const { container } = render(<ImageLoader progress={10} className="aspect-square w-64" />);
    expect(container.firstElementChild!.className).toContain("aspect-square");
    expect(container.querySelector(".bg-muted[aria-hidden='true']")).not.toBeNull();
  });
});
