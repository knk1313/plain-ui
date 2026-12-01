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
});
