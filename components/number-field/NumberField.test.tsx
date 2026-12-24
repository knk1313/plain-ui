import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { NumberField, type NumberFieldProps } from "./index.js";

const input = () => screen.getByRole<HTMLInputElement>("spinbutton");
const decrease = () => screen.getByRole<HTMLButtonElement>("button", { name: "減らす", hidden: true });
const increase = () => screen.getByRole<HTMLButtonElement>("button", { name: "増やす", hidden: true });

function type(text: string) {
  fireEvent.focus(input());
  fireEvent.change(input(), { target: { value: text } });
  fireEvent.blur(input());
}

describe("NumberField", () => {
  it("type=text の入力欄に role=spinbutton と値の範囲を付け、名前を付ける", () => {
    render(<NumberField aria-label="部数" defaultValue={3} min={1} max={99} />);
    const el = input();
    expect(el.type).toBe("text");
    expect(el.getAttribute("aria-label")).toBe("部数");
    expect(el.getAttribute("aria-valuenow")).toBe("3");
    expect(el.getAttribute("aria-valuemin")).toBe("1");
    expect(el.getAttribute("aria-valuemax")).toBe("99");
    expect(el.getAttribute("inputmode")).toBe("numeric");
    expect(el.className).toContain("text-base");
  });

  it("3桁ごとに区切って出し、読み上げでは単位を値に続ける", () => {
    render(<NumberField aria-label="予算" defaultValue={128000} unit="円" />);
    expect(input().value).toBe("128,000");
    expect(input().getAttribute("aria-valuetext")).toBe("128,000円");
  });

  it("単位の記号は、値との間に半角スペースを入れて読み上げる", () => {
    render(<NumberField aria-label="容量" defaultValue={12.5} step={0.5} min={0} unit="GB" />);
    expect(input().getAttribute("aria-valuetext")).toBe("12.5 GB");
    expect(input().getAttribute("inputmode")).toBe("decimal");
  });

  it("かな漢字の変換を確定する Enter（isComposing と keyCode 229）では、値を確定しない", () => {
    const onChange = vi.fn();
    render(<NumberField aria-label="予算" onChange={onChange} />);
    fireEvent.change(input(), { target: { value: "１２" } });
    fireEvent.keyDown(input(), { key: "Enter", isComposing: true });
    fireEvent.keyDown(input(), { key: "Enter", keyCode: 229 });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.keyDown(input(), { key: "Enter" });
    expect(onChange).toHaveBeenCalledWith(12);
  });

  it("入力中は知らせず、離れたときに確定して知らせる", () => {
    const onChange = vi.fn();
    render(<NumberField aria-label="予算" onChange={onChange} />);
    fireEvent.change(input(), { target: { value: "12800" } });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.blur(input());
    expect(onChange).toHaveBeenCalledWith(12800);
    expect(input().value).toBe("12,800");
  });

  it("全角の数字と桁区切りを読み、全角のマイナスも負の数として読む", () => {
    const onChange = vi.fn();
    render(<NumberField aria-label="差" onChange={onChange} />);
    type("１２,８００");
    expect(onChange).toHaveBeenLastCalledWith(12800);
    type("－５");
    expect(onChange).toHaveBeenLastCalledWith(-5);
  });

  it("確定するとき、最小・最大の中に収め、刻みにそろえる", () => {
    const onChange = vi.fn();
    render(<NumberField aria-label="部数" min={1} max={99} onChange={onChange} />);
    type("150");
    expect(onChange).toHaveBeenLastCalledWith(99);
    type("0");
    expect(onChange).toHaveBeenLastCalledWith(1);
    type("2.4");
    expect(onChange).toHaveBeenLastCalledWith(2);
  });

  it("読めない文字は、前の値に戻す。空にしたら null を知らせる", () => {
    const onChange = vi.fn();
    render(<NumberField aria-label="部数" defaultValue={3} onChange={onChange} />);
    type("abc");
    expect(onChange).not.toHaveBeenCalled();
    expect(input().value).toBe("3");
    type("");
    expect(onChange).toHaveBeenLastCalledWith(null);
    expect(input().hasAttribute("aria-valuenow")).toBe(false);
  });

  it("矢印キーで刻みずつ、PageUp と PageDown で10刻みずつ、Home と End で最小と最大へ動かす", () => {
    render(<NumberField aria-label="部数" defaultValue={50} min={1} max={99} />);
    fireEvent.keyDown(input(), { key: "ArrowUp" });
    expect(input().getAttribute("aria-valuenow")).toBe("51");
    fireEvent.keyDown(input(), { key: "ArrowDown" });
    fireEvent.keyDown(input(), { key: "ArrowDown" });
    expect(input().getAttribute("aria-valuenow")).toBe("49");
    fireEvent.keyDown(input(), { key: "PageUp" });
    expect(input().getAttribute("aria-valuenow")).toBe("59");
    fireEvent.keyDown(input(), { key: "PageDown" });
    expect(input().getAttribute("aria-valuenow")).toBe("49");
    fireEvent.keyDown(input(), { key: "End" });
    expect(input().getAttribute("aria-valuenow")).toBe("99");
    fireEvent.keyDown(input(), { key: "Home" });
    expect(input().getAttribute("aria-valuenow")).toBe("1");
  });

  it("小数の刻みでも、浮動小数の誤差を出さない", () => {
    render(<NumberField aria-label="倍率" defaultValue={0.1} step={0.1} min={0} />);
    fireEvent.keyDown(input(), { key: "ArrowUp" });
    fireEvent.keyDown(input(), { key: "ArrowUp" });
    expect(input().value).toBe("0.3");
  });

  it("打ちかけの文字を確定してから、矢印キーで動かす", () => {
    render(<NumberField aria-label="部数" defaultValue={3} />);
    fireEvent.change(input(), { target: { value: "10" } });
    fireEvent.keyDown(input(), { key: "ArrowUp" });
    expect(input().value).toBe("11");
  });

  it("増減のボタンは Tab の順に入れず、入力欄を指し、最小と最大では押せなくする", () => {
    render(<NumberField aria-label="部数" defaultValue={2} min={1} max={3} />);
    expect(decrease().tabIndex).toBe(-1);
    expect(increase().getAttribute("aria-controls")).toBe(input().id);
    fireEvent.click(decrease());
    expect(input().value).toBe("1");
    expect(decrease().disabled).toBe(true);
    fireEvent.click(increase());
    fireEvent.click(increase());
    expect(input().value).toBe("3");
    expect(increase().disabled).toBe(true);
  });

  it("空のときにボタンを押すと、最小の値から始める", () => {
    render(<NumberField aria-label="部数" min={1} />);
    fireEvent.click(increase());
    expect(input().value).toBe("1");
  });

  it("外から値を変えると、入力欄もその値にそろえる", () => {
    function Controlled(props: Partial<NumberFieldProps>) {
      const [value, setValue] = useState<number | null>(5);
      return (
        <>
          <NumberField aria-label="部数" value={value} onChange={setValue} {...props} />
          <button type="button" onClick={() => setValue(1200)}>
            戻す
          </button>
        </>
      );
    }
    render(<Controlled />);
    fireEvent.click(screen.getByRole("button", { name: "戻す" }));
    expect(input().value).toBe("1,200");
  });

  it("フォームには、区切りのない数値を name で送る", () => {
    const { container } = render(<NumberField aria-label="予算" name="budget" defaultValue={12800} unit="円" />);
    const hidden = container.querySelector<HTMLInputElement>('input[type="hidden"][name="budget"]');
    expect(hidden?.value).toBe("12800");
  });

  it("押せないときは、キーでもボタンでも値を変えない", () => {
    render(<NumberField aria-label="部数" defaultValue={3} disabled />);
    fireEvent.keyDown(input(), { key: "ArrowUp" });
    expect(input().value).toBe("3");
    expect(increase().disabled).toBe(true);
  });

  it("名前がないと、1回だけ知らせる", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = render(<NumberField />);
    rerender(<NumberField />);
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });
});

describe("NumberField のカウンター（buttons=\"sides\"）", () => {
  it("減らすボタンを入力欄の前、増やすボタンを後ろに置き、1つずつ動かす", () => {
    const onChange = vi.fn();
    render(<NumberField aria-label="人数" buttons="sides" min={1} max={3} defaultValue={2} onChange={onChange} />);
    const input = screen.getByRole("spinbutton", { name: "人数" });
    const decrease = screen.getByRole("button", { name: "減らす" });
    const increase = screen.getByRole("button", { name: "増やす" });
    expect(decrease.compareDocumentPosition(input) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(input.compareDocumentPosition(increase) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    fireEvent.click(increase);
    expect(onChange).toHaveBeenLastCalledWith(3);
    expect((increase as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(decrease);
    fireEvent.click(decrease);
    expect(onChange).toHaveBeenLastCalledWith(1);
    expect((decrease as HTMLButtonElement).disabled).toBe(true);
    // ボタンは Spinbutton パターンのとおり Tab の順に入れない
    expect(decrease.tabIndex).toBe(-1);
  });

  it("矢印キー、Home、End、打って入れる操作は、ふつうの NumberField と同じに動き、aria-valuenow を替える", () => {
    const onChange = vi.fn();
    render(<NumberField aria-label="人数" buttons="sides" min={1} max={10} defaultValue={2} unit="人" onChange={onChange} />);
    const field = screen.getByRole<HTMLInputElement>("spinbutton", { name: "人数" });
    fireEvent.keyDown(field, { key: "ArrowUp" });
    expect(onChange).toHaveBeenLastCalledWith(3);
    expect(field.getAttribute("aria-valuenow")).toBe("3");
    fireEvent.keyDown(field, { key: "End" });
    expect(field.getAttribute("aria-valuenow")).toBe("10");
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "増やす" }).disabled).toBe(true);
    fireEvent.keyDown(field, { key: "Home" });
    expect(field.getAttribute("aria-valuenow")).toBe("1");
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "減らす" }).disabled).toBe(true);
    fireEvent.focus(field);
    fireEvent.change(field, { target: { value: "５" } });
    fireEvent.blur(field);
    expect(onChange).toHaveBeenLastCalledWith(5);
    // 単位も読み上げに含める
    expect(field.getAttribute("aria-valuetext")).toBe("5人");
  });

  it.each<[string, Partial<NumberFieldProps>]>([
    ["刻みに合わない値", { value: 1500, step: 1000, min: 0 }],
    ["刻みより細かい小数", { value: 12.5 }],
    ["最大を超えた値", { value: 120, max: 100 }],
    ["書き換えられない欄の、刻みに合わない値", { value: 1500, step: 1000, min: 0, readOnly: true }],
  ])("%sは、文字を変えずに通り過ぎても、Enter を押しても、書き換えない", (_, props) => {
    const onChange = vi.fn();
    render(<NumberField aria-label="予算" onChange={onChange} {...props} />);
    fireEvent.focus(input());
    fireEvent.keyDown(input(), { key: "Enter" });
    fireEvent.blur(input());
    expect(onChange).not.toHaveBeenCalled();
  });

  it("disabled のときは、両方のボタンを押せなくし、キーでも値を変えない", () => {
    render(<NumberField aria-label="人数" buttons="sides" defaultValue={2} disabled />);
    const field = screen.getByRole<HTMLInputElement>("spinbutton", { name: "人数" });
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "減らす" }).disabled).toBe(true);
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "増やす" }).disabled).toBe(true);
    fireEvent.keyDown(field, { key: "ArrowDown" });
    expect(field.value).toBe("2");
  });
});
