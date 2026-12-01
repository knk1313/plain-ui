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

  it("placeholder を渡すと、先頭に選べない空の選択肢を置き、値の指定がなければそれを選んだ状態で始める", () => {
    render(<Select aria-label="保存先のフォルダ" placeholder="選択してください">{options()}</Select>);
    const select = screen.getByRole("combobox") as HTMLSelectElement;
    const first = select.options[0]!;
    expect(first.value).toBe("");
    expect(first.disabled).toBe(true);
    expect(first.textContent).toBe("選択してください");
    expect(select.value).toBe("");
    expect(first.selected).toBe(true);
  });

  it("placeholder を渡しても、defaultValue や value の指定を優先する", () => {
    const { rerender } = render(
      <Select aria-label="保存先のフォルダ" placeholder="選択してください" defaultValue="specs">{options()}</Select>,
    );
    expect((screen.getByRole("combobox") as HTMLSelectElement).value).toBe("specs");
    rerender(<Select aria-label="保存先のフォルダ" placeholder="選択してください" value="minutes" onChange={() => {}}>{options()}</Select>);
    expect((screen.getByRole("combobox") as HTMLSelectElement).value).toBe("minutes");
  });

  it("制御する value が空のときは、空の選択肢を出す", () => {
    render(<Select aria-label="保存先のフォルダ" placeholder="選択してください" value="" onChange={() => {}}>{options()}</Select>);
    const select = screen.getByRole("combobox") as HTMLSelectElement;
    expect(select.value).toBe("");
    expect(select.selectedOptions[0]!.textContent).toBe("選択してください");
  });

  it("required で空の選択肢のままだと、未入力として検査に落ち、選ぶと通る", () => {
    render(<Select aria-label="保存先のフォルダ" placeholder="選択してください" required>{options()}</Select>);
    const select = screen.getByRole("combobox") as HTMLSelectElement;
    expect(select.validity.valueMissing).toBe(true);
    fireEvent.change(select, { target: { value: "specs" } });
    expect(select.validity.valueMissing).toBe(false);
  });

  it("空の選択肢を選んでいる間だけ、文字を muted-foreground にするクラスを持つ", () => {
    render(<Select aria-label="保存先のフォルダ" placeholder="選択してください">{options()}</Select>);
    const select = screen.getByRole("combobox");
    expect(select.className).toContain("[&:has(option[data-placeholder]:checked)]:text-muted-foreground");
    expect(select.matches(":has(option[data-placeholder]:checked)")).toBe(true);
    fireEvent.change(select, { target: { value: "specs" } });
    expect(select.matches(":has(option[data-placeholder]:checked)")).toBe(false);
  });

  it("placeholder を渡さないときは、空の選択肢を足さない", () => {
    render(<Select aria-label="保存先のフォルダ">{options()}</Select>);
    expect((screen.getByRole("combobox") as HTMLSelectElement).options).toHaveLength(2);
  });

  it("Field と組み合わせると、ラベル、required、エラーを select に結び付ける", () => {
    render(
      <Field id="folder" label="保存先のフォルダ" required error="保存先のフォルダを選択してください。">
        <Select placeholder="選択してください">{options()}</Select>
      </Field>,
    );
    const select = screen.getByLabelText(/保存先のフォルダ/);
    expect(select.tagName).toBe("SELECT");
    expect(select).toHaveProperty("required", true);
    expect(select.getAttribute("aria-invalid")).toBe("true");
    expect(select.getAttribute("aria-describedby")).toBe("folder-error");
  });

  it("disabled のときは、ネイティブの disabled にして、選べなくする", () => {
    render(<Select aria-label="保存先のフォルダ" disabled>{options()}</Select>);
    expect(screen.getByRole<HTMLSelectElement>("combobox", { name: "保存先のフォルダ" }).disabled).toBe(true);
  });

  it("aria-invalid を select にそのまま付ける", () => {
    const { rerender } = render(<Select aria-label="保存先のフォルダ" aria-invalid>{options()}</Select>);
    expect(screen.getByRole("combobox").getAttribute("aria-invalid")).toBe("true");
    rerender(<Select aria-label="保存先のフォルダ">{options()}</Select>);
    expect(screen.getByRole("combobox").hasAttribute("aria-invalid")).toBe(false);
  });

  it("選択肢が0個でも、落ちずに select を描く", () => {
    render(<Select aria-label="保存先のフォルダ">{null}</Select>);
    expect(screen.getByRole("combobox", { name: "保存先のフォルダ" })).toBeTruthy();
    expect(screen.queryAllByRole("option")).toHaveLength(0);
  });

  it("ひどく長い選択肢の名前でも、名前のまま選択肢として見つけられ、選べる", () => {
    const long = "週次の定例の議事録をまとめたフォルダ".repeat(10);
    const onChange = vi.fn();
    render(
      <Select aria-label="保存先のフォルダ" onChange={onChange}>
        <option value="short">議事録</option>
        <option value="long">{long}</option>
      </Select>,
    );
    expect(screen.getByRole("option", { name: long })).toBeTruthy();
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "long" } });
    expect(onChange).toHaveBeenCalledOnce();
  });
});
