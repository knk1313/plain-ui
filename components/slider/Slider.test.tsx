import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { Slider, formatSliderValue } from "./index.js";
import { Field } from "../field/index.js";
import { Label } from "../label/index.js";

const slider = (name: string) => screen.getByRole("slider", { name });

// 値を外の状態で持つ
function Volume({ onChange }: { onChange?: (value: number) => void }) {
  const [value, setValue] = useState(40);
  return (
    <>
      <Label htmlFor="volume">音量</Label>
      <Slider
        id="volume"
        value={value}
        onChange={next => {
          setValue(next);
          onChange?.(next);
        }}
        unit="%"
      />
    </>
  );
}

describe("Slider", () => {
  afterEach(() => vi.restoreAllMocks());

  it("ネイティブの type=range で、min、max、step を属性で渡す。省いたときは0、100、1", () => {
    const { rerender } = render(<Slider value={40} onChange={() => {}} aria-label="音量" />);
    expect(slider("音量").getAttribute("type")).toBe("range");
    expect(slider("音量").getAttribute("min")).toBe("0");
    expect(slider("音量").getAttribute("max")).toBe("100");
    expect(slider("音量").getAttribute("step")).toBe("1");
    rerender(<Slider value={20} onChange={() => {}} min={10} max={100} step={10} aria-label="音量" />);
    expect(slider("音量").getAttribute("min")).toBe("10");
    expect(slider("音量").getAttribute("max")).toBe("100");
    expect(slider("音量").getAttribute("step")).toBe("10");
    expect((slider("音量") as HTMLInputElement).value).toBe("20");
  });

  it("動かすと、数値にした値で onChange を呼び、値の表示と aria-valuetext が変わる", () => {
    const onChange = vi.fn();
    const { container } = render(<Volume onChange={onChange} />);
    fireEvent.change(slider("音量"), { target: { value: "65" } });
    expect(onChange).toHaveBeenLastCalledWith(65);
    expect(slider("音量").getAttribute("aria-valuetext")).toBe("65%");
    expect(container.querySelector("[aria-hidden='true'].grid")?.lastElementChild?.textContent).toBe("65%");
  });

  it("値の表示は読み上げから外し、aria-valuetext に単位を含めて伝える", () => {
    const { container } = render(<Slider value={12} onChange={() => {}} min={10} max={100} step={10} unit="件" aria-label="件数" />);
    expect(slider("件数").getAttribute("aria-valuetext")).toBe("12件");
    const display = container.querySelector(".grid")!;
    expect(display.getAttribute("aria-hidden")).toBe("true");
    // min と max の文字を見えない形で重ね、長いほうの幅を保つ
    expect([...display.children].map(child => child.textContent)).toEqual(["10件", "100件", "12件"]);
  });

  it("単位は、英字なら半角スペースを挟み、記号と日本語の助数詞は続け、桁を区切る", () => {
    expect(formatSliderValue(16, "px")).toBe("16 px");
    expect(formatSliderValue(75, "%")).toBe("75%");
    expect(formatSliderValue(15000, "円")).toBe("15,000円");
    expect(formatSliderValue(0.5)).toBe("0.5");
  });

  it("<Label htmlFor> と Field で名前が付き、補足の説明を aria-describedby で結ぶ", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <Field id="page-size" label="1ページに出す件数" description="10件ごとに選べます。">
        <Slider value={20} onChange={() => {}} min={10} max={100} step={10} unit="件" />
      </Field>,
    );
    expect(slider("1ページに出す件数").getAttribute("aria-describedby")).toBe("page-size-description");
    expect(warn).not.toHaveBeenCalled();
  });

  it("disabled のときはネイティブの disabled にし、全体を薄くする", () => {
    const { container } = render(<Slider value={40} onChange={() => {}} disabled aria-label="音量" />);
    expect((slider("音量") as HTMLInputElement).disabled).toBe(true);
    expect((container.firstElementChild as HTMLElement).className).toContain("has-disabled:opacity-50");
  });

  it("つまみの押せる範囲を44×44pxにし、見た目は20pxの円で描き、フォーカスの輪を付ける", () => {
    render(<Slider value={40} onChange={() => {}} aria-label="音量" />);
    const className = slider("音量").className;
    for (const engine of ["-webkit-slider-thumb", "-moz-range-thumb"]) {
      // 44pxの箱から12pxの透明な枠を引いて、見た目の円を20pxにする
      expect(className).toContain(`[&::${engine}]:box-border`);
      expect(className).toContain(`[&::${engine}]:size-11`);
      expect(className).toContain(`[&::${engine}]:border-12`);
      expect(className).toContain(`[&::${engine}]:bg-clip-padding`);
      expect(className).toContain(`focus-visible:[&::${engine}]:outline-ring`);
    }
    expect(className).toContain("h-11");
  });

  it("溝は、済んだ量をつまみの中心まで塗る。範囲の外の値は端に寄せる", () => {
    const fill = (container: HTMLElement) => (container.querySelector(".bg-primary") as HTMLElement).style.width;
    // jsdom は calc() を約めて持つので、同じ式を別の要素に入れて約めた形と比べる
    const width = (ratio: number) => {
      const element = document.createElement("div");
      element.style.width = `calc(10px + ${ratio} * (100% - 20px))`;
      return element.style.width;
    };
    const { container, rerender } = render(<Slider value={50} onChange={() => {}} aria-label="音量" />);
    expect(fill(container)).toBe(width(0.5));
    rerender(<Slider value={150} onChange={() => {}} aria-label="音量" />);
    expect(fill(container)).toBe(width(1));
    rerender(<Slider value={5} onChange={() => {}} min={10} max={10} aria-label="音量" />);
    expect(fill(container)).toBe(width(0));
  });

  it("名前がないときだけ、console.warn で1回知らせる", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender, unmount } = render(<Slider value={40} onChange={() => {}} />);
    rerender(<Slider value={50} onChange={() => {}} />);
    expect(warn).toHaveBeenCalledTimes(1);
    unmount();
    warn.mockClear();
    render(<Volume />);
    expect(warn).not.toHaveBeenCalled();
  });

  it("単位を省いたときは、値だけを aria-valuetext と値の表示にし、小数の刻みも、その値のまま見せる", () => {
    const { container } = render(<Slider value={0.5} onChange={() => {}} min={0} max={1} step={0.1} aria-label="不透明度" />);
    expect(slider("不透明度").getAttribute("aria-valuetext")).toBe("0.5");
    expect(slider("不透明度").getAttribute("step")).toBe("0.1");
    // 値の表示にも、同じ値が出る
    expect(container.textContent).toContain("0.5");
  });

  it("負の値を含む範囲でも、値を数値にして onChange へ渡す", () => {
    const onChange = vi.fn();
    render(<Slider value={0} onChange={onChange} min={-10} max={10} aria-label="余白" />);
    fireEvent.change(slider("余白"), { target: { value: "-5" } });
    expect(onChange).toHaveBeenLastCalledWith(-5);
  });

  it("disabled のとき、値の表示は残し、aria-valuetext で今の値を伝える", () => {
    const { container } = render(<Slider value={40} onChange={() => {}} disabled unit="%" aria-label="音量" />);
    expect(slider("音量").getAttribute("aria-valuetext")).toBe("40%");
    expect((slider("音量") as HTMLInputElement).disabled || slider("音量").getAttribute("aria-disabled") === "true").toBe(true);
    // 値の表示（40%）が、押せない間も消えない
    expect(container.textContent).toContain("40%");
  });
});
