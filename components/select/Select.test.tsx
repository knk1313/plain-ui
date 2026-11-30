import { fireEvent, render, screen } from "@testing-library/react";
import { Select } from "./Select.js";
import { Field } from "../field/Field.js";

function options() {
  return (
    <>
      <option value="minutes">議事録</option>
      <option value="specs">仕様書</option>
    </>
  );
}

describe("Select", () => {
  it("ネイティブの select で描き、文字を text-base、押せる範囲を44px以上にする", () => {
    render(<Select aria-label="保存先のフォルダ">{options()}</Select>);
    const select = screen.getByRole("combobox", { name: "保存先のフォルダ" });
    expect(select.tagName).toBe("SELECT");
    expect(select.className).toContain("text-base");
    expect(select.className).toContain("min-h-11");
  });

  it("選んだ値を onChange で受け取れる", () => {
    const values: string[] = [];
    render(
      <Select aria-label="保存先のフォルダ" defaultValue="minutes" onChange={e => values.push(e.target.value)}>
        {options()}
      </Select>,
    );
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "specs" } });
    expect(values).toEqual(["specs"]);
  });

  it("矢印のアイコンを読み上げから外す", () => {
    const { container } = render(<Select aria-label="保存先のフォルダ">{options()}</Select>);
    expect(container.querySelector("svg")!.getAttribute("aria-hidden")).toBe("true");
  });

  it("className は select ではなく外側の要素に付ける", () => {
    const { container } = render(<Select aria-label="保存先のフォルダ" className="mt-4">{options()}</Select>);
    expect((container.firstChild as HTMLElement).className).toContain("mt-4");
    expect(screen.getByRole("combobox").className).not.toContain("mt-4");
  });

  it("Field と組み合わせると、ラベル、required、エラーを select に結び付ける", () => {
    render(
      <Field id="folder" label="保存先のフォルダ" required error="フォルダを選んでください。">
        <Select defaultValue="">
          <option value="">選んでください</option>
          {options()}
        </Select>
      </Field>,
    );
    const select = screen.getByLabelText(/保存先のフォルダ/);
    expect(select.tagName).toBe("SELECT");
    expect(select).toHaveProperty("required", true);
    expect(select.getAttribute("aria-invalid")).toBe("true");
    expect(select.getAttribute("aria-describedby")).toBe("folder-error");
  });
});
