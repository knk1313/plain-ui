import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { Checkbox } from "./Checkbox.js";

describe("Checkbox", () => {
  it("ネイティブのチェックボックスを、ラベルの文字と結び付ける", () => {
    render(<Checkbox>利用規約に同意する</Checkbox>);
    const checkbox = screen.getByRole("checkbox", { name: "利用規約に同意する" });
    expect(checkbox).toHaveProperty("type", "checkbox");
    // ラベルの文字を押しても切り替わる
    fireEvent.click(screen.getByText("利用規約に同意する"));
    expect(checkbox).toHaveProperty("checked", true);
  });

  it("並びの大きさは見た目の箱（20px）のままにし、押せる範囲だけを見えない領域で44pxに広げる", () => {
    const { container } = render(<Checkbox aria-label="週次の定例の議事録を選ぶ" />);
    const checkbox = screen.getByRole("checkbox", { name: "週次の定例の議事録を選ぶ" });
    // 表の行に置いても、行を44pxに広げない
    expect(checkbox.parentElement?.className).toContain("size-5");
    expect(checkbox.parentElement?.className).not.toContain("size-11");
    // 20pxの箱の外へ12pxずつ広げて、44pxにする
    expect(checkbox.className).toContain("-inset-3");
    expect(container.querySelector(".rounded-sm")).not.toBeNull();
  });

  it("ラベルの文字と組み合わせるときは、箱を1行目の高さの枠に入れ、行を44px以上にして、押せる範囲を保つ", () => {
    render(<Checkbox>利用規約に同意する</Checkbox>);
    const checkbox = screen.getByRole("checkbox");
    // 箱は20pxのまま、押せる範囲は箱の外へ12pxずつ広げて44pxにする
    expect(checkbox.parentElement?.className).toContain("size-5");
    expect(checkbox.className).toContain("-inset-3");
    // 文字が折り返しても、箱を1行目に揃える（Radio と同じ形）
    const firstLine = checkbox.parentElement?.parentElement;
    expect(firstLine?.className).toContain("h-lh");
    expect(firstLine?.parentElement?.className).toContain("items-start");
    // 行の全体（label）を44px以上にし、文字を押しても切り替わる
    const label = checkbox.closest("label");
    expect(label?.className).toContain("min-h-11");
    expect(label?.textContent).toBe("利用規約に同意する");
  });

  it("indeterminate を props に合わせ、押して外れても描き直すと戻す", () => {
    function SelectAll() {
      const [count, setCount] = useState(1);
      return <Checkbox aria-label="すべて選ぶ" checked={count === 3} indeterminate={count > 0 && count < 3} onChange={() => setCount(c => c)} />;
    }
    render(<SelectAll />);
    const checkbox = screen.getByRole("checkbox", { name: "すべて選ぶ" }) as HTMLInputElement;
    expect(checkbox.indeterminate).toBe(true);
    fireEvent.click(checkbox);
    // 選んだ数が変わらなければ、一部だけ選んだ状態のまま
    expect(checkbox.indeterminate).toBe(true);
    expect(checkbox.checked).toBe(false);
  });

  it("indeterminate を省くと、一部だけ選んだ状態にしない", () => {
    render(<Checkbox aria-label="すべて選ぶ" />);
    expect((screen.getByRole("checkbox") as HTMLInputElement).indeterminate).toBe(false);
  });

  it("エラーの aria-invalid と aria-describedby を、そのまま input に付ける", () => {
    render(<Checkbox aria-invalid aria-describedby="terms-error">利用規約に同意する</Checkbox>);
    const checkbox = screen.getByRole("checkbox");
    expect(checkbox.getAttribute("aria-invalid")).toBe("true");
    expect(checkbox.getAttribute("aria-describedby")).toBe("terms-error");
  });

  it("disabled のときは押しても切り替わらず、全体を薄くする", () => {
    render(<Checkbox disabled>利用規約に同意する</Checkbox>);
    const checkbox = screen.getByRole("checkbox");
    fireEvent.click(screen.getByText("利用規約に同意する"));
    expect(checkbox).toHaveProperty("checked", false);
    expect(checkbox.closest("label")?.className).toContain("has-disabled:opacity-50");
  });

  it("名前のないチェックボックスを1回だけ知らせる", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = render(<Checkbox />);
    rerender(<Checkbox />);
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  it("checked を渡すと選んだ状態にし、押すと onChange を呼ぶ。使う側が checked を変えなければ、選びは戻る", () => {
    const onChange = vi.fn();
    render(<Checkbox checked={false} onChange={onChange}>利用規約に同意する</Checkbox>);
    const checkbox = screen.getByRole<HTMLInputElement>("checkbox", { name: "利用規約に同意する" });
    fireEvent.click(checkbox);
    expect(onChange).toHaveBeenCalledOnce();
    expect(checkbox.checked).toBe(false);
  });

  it("defaultChecked で最初から選び、押すたびに選びを切り替える", () => {
    render(<Checkbox defaultChecked>利用規約に同意する</Checkbox>);
    const checkbox = screen.getByRole<HTMLInputElement>("checkbox");
    expect(checkbox.checked).toBe(true);
    fireEvent.click(checkbox);
    expect(checkbox.checked).toBe(false);
  });

  it("disabled と indeterminate を組み合わせても、押せないまま、一部だけ選んだ状態を保つ", () => {
    render(<Checkbox disabled indeterminate aria-label="すべて選ぶ" />);
    const checkbox = screen.getByRole<HTMLInputElement>("checkbox", { name: "すべて選ぶ" });
    expect(checkbox.indeterminate).toBe(true);
    expect(checkbox.disabled).toBe(true);
  });

  it("ひどく長い文言でも、名前をそのまま持つ", () => {
    const long = "利用規約とプライバシーポリシーの全文を読み、内容に同意する".repeat(5);
    render(<Checkbox>{long}</Checkbox>);
    expect(screen.getByRole("checkbox", { name: long })).toBeTruthy();
  });
});
