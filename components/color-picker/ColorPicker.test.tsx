import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { ColorPicker, accentColors, type AccentColor } from "./index.js";

function Picker({ onChange }: { onChange?: (value: AccentColor) => void }) {
  const [value, setValue] = useState<AccentColor>("mono");
  return (
    <ColorPicker
      legend="アクセントの色"
      value={value}
      onChange={next => {
        setValue(next);
        onChange?.(next);
      }}
    />
  );
}

describe("ColorPicker", () => {
  it("fieldset と legend で名前を付け、tokens.json のアクセントの色を、名前の付いたラジオボタンで並べる", () => {
    render(<Picker />);
    expect(screen.getByRole("group", { name: "アクセントの色" })).toBeTruthy();
    const radios = screen.getAllByRole("radio");
    expect(radios.map(r => r.getAttribute("value"))).toEqual(["mono", "blue", "purple", "green", "red", "orange"]);
    expect(radios.map(r => (r as HTMLInputElement).labels?.[0].textContent)).toEqual(accentColors.map(c => c.label));
    // 同じグループの名前で、矢印キーの移動をブラウザーに任せる
    expect(new Set(radios.map(r => r.getAttribute("name"))).size).toBe(1);
  });

  it("選んだ色で onChange を呼び、選択を切り替える", () => {
    const onChange = vi.fn();
    render(<Picker onChange={onChange} />);
    expect((screen.getByRole("radio", { name: "白黒" }) as HTMLInputElement).checked).toBe(true);
    fireEvent.click(screen.getByRole("radio", { name: "ブルー" }));
    expect(onChange).toHaveBeenCalledWith("blue");
    expect((screen.getByRole("radio", { name: "ブルー" }) as HTMLInputElement).checked).toBe(true);
  });

  it("見本の丸に、その色の data-accent を付ける", () => {
    render(<Picker />);
    const swatch = screen.getByRole("radio", { name: "グリーン" }).parentElement?.querySelector("[data-accent]");
    expect(swatch?.getAttribute("data-accent")).toBe("green");
  });

  it.each(accentColors.map(c => [c.label, c.value] as const))("%s は名前で見つかり、見本の丸に data-accent=%s を付けて読み上げから外す", (label, value) => {
    render(<Picker />);
    const radio = screen.getByRole("radio", { name: label });
    expect(radio.getAttribute("value")).toBe(value);
    const swatch = radio.parentElement?.querySelector("[data-accent]");
    expect(swatch?.getAttribute("data-accent")).toBe(value);
    expect(swatch?.getAttribute("aria-hidden")).toBe("true");
  });

  it("選んだ色だけを checked にし、印と名前の文字の色を、選んだ色へ移す", () => {
    render(<Picker />);
    const checked = () => screen.getAllByRole<HTMLInputElement>("radio").filter(r => r.checked).map(r => r.value);
    const nameOf = (label: string) => screen.getByText(label);
    const markIn = (label: string) => screen.getByRole("radio", { name: label }).parentElement?.querySelector("[data-accent] svg");
    expect(checked()).toEqual(["mono"]);
    expect(markIn("白黒")).toBeTruthy();
    expect(nameOf("白黒").className).toBe("text-foreground");
    fireEvent.click(screen.getByRole("radio", { name: "レッド" }));
    expect(checked()).toEqual(["red"]);
    // 色だけに頼らず、印と文字の色でも示す。前の色からは外す
    expect(markIn("レッド")).toBeTruthy();
    expect(markIn("白黒")).toBeFalsy();
    expect(nameOf("レッド").className).toBe("text-foreground");
    expect(nameOf("白黒").className).toBe("text-muted-foreground");
  });

  it("選んだ名前は太くしない", () => {
    render(<Picker />);
    expect(screen.getByText("白黒").className).not.toMatch(/font-(medium|semibold|bold)/);
  });

  it("name を渡すとフォームの名前にし、省いたときは部品ごとに重ならない名前を付ける", () => {
    render(
      <>
        <ColorPicker legend="アクセントの色" value="mono" onChange={() => {}} name="accent" />
        <ColorPicker legend="ほかの色" value="mono" onChange={() => {}} />
        <ColorPicker legend="もう1つの色" value="mono" onChange={() => {}} />
      </>,
    );
    const namesIn = (legend: string) =>
      new Set(Array.from(screen.getByRole("group", { name: legend }).querySelectorAll("input")).map(input => input.name));
    expect([...namesIn("アクセントの色")]).toEqual(["accent"]);
    const other = [...namesIn("ほかの色")];
    const another = [...namesIn("もう1つの色")];
    expect(other).toHaveLength(1);
    expect(another).toHaveLength(1);
    expect(other[0]).not.toBe(another[0]);
  });

  it("ラジオボタンにはキーボードでフォーカスでき、丸の外にフォーカスの輪を出す", () => {
    render(<Picker />);
    const radio = screen.getByRole("radio", { name: "白黒" });
    radio.focus();
    expect(document.activeElement).toBe(radio);
    expect(radio.parentElement?.className).toContain("has-focus-visible:ring-2");
  });
});
