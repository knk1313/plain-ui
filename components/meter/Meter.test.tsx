import { render, screen } from "@testing-library/react";
import { Label } from "../label/index.js";
import { Meter } from "./index.js";

const meter = (name: string) => screen.getByRole("meter", { name });

describe("Meter", () => {
  afterEach(() => vi.restoreAllMocks());

  it("ネイティブの <meter> で、値と範囲を属性で伝える。min は0、max は100を既定にする", () => {
    render(<Meter value={40} aria-label="点数" />);
    const el = meter("点数");
    expect(el.tagName).toBe("METER");
    expect(el.getAttribute("value")).toBe("40");
    expect(el.getAttribute("min")).toBe("0");
    expect(el.getAttribute("max")).toBe("100");
    // 範囲を渡さないときは、範囲の文字を出さず、割合だけを出す
    expect(el.hasAttribute("aria-describedby")).toBe(false);
    expect(screen.getByText("40%")).toBeTruthy();
  });

  it("少ないほど良い範囲（optimum < low）で、良い・注意・悪いを文字で示し、棒から aria-describedby で結ぶ", () => {
    const props = { max: 50, low: 35, high: 45, optimum: 0 };
    const { rerender } = render(<Meter {...props} value={10} aria-label="容量" />);
    const described = () => document.getElementById(meter("容量").getAttribute("aria-describedby")!)?.textContent;
    expect(described()).toBe("良い");
    rerender(<Meter {...props} value={40} aria-label="容量" />);
    expect(described()).toBe("注意");
    rerender(<Meter {...props} value={48} aria-label="容量" />);
    expect(described()).toBe("悪い");
  });

  it("高いほど良い範囲（optimum > high）と、真ん中が良い範囲の文字", () => {
    const { rerender } = render(<Meter value={90} low={50} high={80} optimum={100} aria-label="点数" />);
    expect(screen.getByText("良い")).toBeTruthy();
    rerender(<Meter value={60} low={50} high={80} optimum={100} aria-label="点数" />);
    expect(screen.getByText("注意")).toBeTruthy();
    rerender(<Meter value={20} low={50} high={80} optimum={100} aria-label="点数" />);
    expect(screen.getByText("悪い")).toBeTruthy();
    rerender(<Meter value={60} low={40} high={70} aria-label="点数" />);
    expect(screen.getByText("良い")).toBeTruthy();
    rerender(<Meter value={90} low={40} high={70} aria-label="点数" />);
    expect(screen.getByText("注意")).toBeTruthy();
  });

  it("levelLabels で範囲の文字を替え、valueText で値の文字を替える。valueText は棒の aria-valuetext にして、単位と全体の量を読ませる", () => {
    render(<Meter value={38} max={50} low={35} high={45} optimum={0} valueText="38 GB / 50 GB" levelLabels={{ fair: "残りわずか" }} aria-label="容量" />);
    expect(screen.getByText("残りわずか")).toBeTruthy();
    // 見える文字は読み上げから外し、同じ文字を棒に持たせる（二重に読ませない）
    expect(screen.getByText("38 GB / 50 GB").getAttribute("aria-hidden")).toBe("true");
    expect(meter("容量").getAttribute("aria-valuetext")).toBe("38 GB / 50 GB");
  });

  it("valueText を省いたときは aria-valuetext を付けず、棒の値をそのまま読ませる", () => {
    render(<Meter value={40} aria-label="点数" />);
    expect(meter("点数").hasAttribute("aria-valuetext")).toBe(false);
  });

  it("<Label htmlFor> で名前が付けば知らせず、名前がなければ1回だけ知らせる", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { unmount } = render(
      <>
        <Label htmlFor="storage">ストレージ</Label>
        <Meter id="storage" value={10} />
      </>,
    );
    expect(meter("ストレージ")).toBeTruthy();
    expect(warn).not.toHaveBeenCalled();
    unmount();
    const { rerender } = render(<Meter value={10} />);
    rerender(<Meter value={20} />);
    expect(warn).toHaveBeenCalledTimes(1);
  });
});
