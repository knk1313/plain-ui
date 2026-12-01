import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { Field } from "../field/Field.js";
import { OtpInput } from "./index.js";

// 値を外の状態で持ち、Field でラベルとエラーを付ける
function VerifyCode({ initial = "", length, error, onChange }: { initial?: string; length?: number; error?: string; onChange?: (value: string) => void }) {
  const [code, setCode] = useState(initial);
  return (
    <Field id="verify-code" label="確認のコード" error={error}>
      <OtpInput
        value={code}
        length={length}
        onChange={value => {
          setCode(value);
          onChange?.(value);
        }}
      />
    </Field>
  );
}

const input = () => screen.getByRole<HTMLInputElement>("textbox", { name: "確認のコード" });
const boxes = (container: HTMLElement) => Array.from(container.querySelectorAll("[aria-hidden='true'] > span"));

describe("OtpInput", () => {
  it("1つの入力欄にし、ワンタイムコードの自動入力と数字のキーボードの属性を付ける", () => {
    render(<VerifyCode />);
    expect(screen.getAllByRole("textbox")).toHaveLength(1);
    expect(input().getAttribute("autocomplete")).toBe("one-time-code");
    expect(input().getAttribute("inputmode")).toBe("numeric");
    expect(input().type).toBe("text");
    // 貼り付けた区切りを数字に直す前に切らないよう、maxlength は付けない
    expect(input().hasAttribute("maxlength")).toBe(false);
  });

  it("桁数だけ枠を描き、枠は読み上げから外して、入った数字を桁ごとに出す", () => {
    const { container } = render(<VerifyCode initial="482" />);
    const spans = boxes(container);
    expect(spans).toHaveLength(6);
    expect(spans.map(span => span.textContent)).toEqual(["4", "8", "2", "", "", ""]);
    expect(input().value).toBe("482");
  });

  it("length で桁数を変える", () => {
    const { container } = render(<VerifyCode length={4} />);
    expect(boxes(container)).toHaveLength(4);
  });

  it("全角の数字を半角に直し、空白やハイフンを外して、桁数で切る", () => {
    const onChange = vi.fn();
    render(<VerifyCode onChange={onChange} />);
    fireEvent.change(input(), { target: { value: "１２３ - ４５６７" } });
    expect(onChange).toHaveBeenLastCalledWith("123456");
    expect(input().value).toBe("123456");
  });

  it("数字のない入力では知らせず、値を変えない", () => {
    const onChange = vi.fn();
    render(<VerifyCode initial="12" onChange={onChange} />);
    fireEvent.change(input(), { target: { value: "12a" } });
    expect(onChange).not.toHaveBeenCalled();
    expect(input().value).toBe("12");
  });

  it("全桁のコードを貼り付けると、入っている桁を選び、貼り付けで入れ替えられるようにする", () => {
    render(<VerifyCode initial="99" />);
    input().focus();
    input().setSelectionRange(2, 2);
    fireEvent.paste(input(), { clipboardData: { getData: () => "123 456" } });
    expect(input().selectionStart).toBe(0);
    expect(input().selectionEnd).toBe(2);
  });

  it("桁の足りない貼り付けでは、選ぶ範囲を変えない", () => {
    render(<VerifyCode initial="99" />);
    input().focus();
    input().setSelectionRange(2, 2);
    fireEvent.paste(input(), { clipboardData: { getData: () => "12" } });
    expect(input().selectionStart).toBe(2);
  });

  it("カーソルを途中に動かしても、末尾に戻す。すべてを選んだときは選んだままにする", () => {
    render(<VerifyCode initial="4829" />);
    input().focus();
    input().setSelectionRange(1, 1);
    fireEvent.select(input());
    expect(input().selectionStart).toBe(4);
    input().setSelectionRange(0, 4);
    fireEvent.select(input());
    expect(input().selectionStart).toBe(0);
    expect(input().selectionEnd).toBe(4);
  });

  it("変換中は値を直さず、確定したときに半角の数字に直して知らせる", () => {
    const onChange = vi.fn();
    render(<VerifyCode onChange={onChange} />);
    fireEvent.compositionStart(input());
    fireEvent.change(input(), { target: { value: "１２" } });
    expect(onChange).not.toHaveBeenCalled();
    expect(input().value).toBe("１２");
    fireEvent.compositionEnd(input());
    expect(onChange).toHaveBeenLastCalledWith("12");
    expect(input().value).toBe("12");
  });

  it("Field のエラーを、入力欄の aria-invalid と aria-describedby で結ぶ", () => {
    render(<VerifyCode error="6桁の確認のコードを入力してください。" />);
    expect(input().getAttribute("aria-invalid")).toBe("true");
    expect(input().getAttribute("aria-describedby")).toBe("verify-code-error");
    expect(document.getElementById("verify-code-error")?.textContent).toContain("6桁の確認のコードを入力してください。");
  });

  it("名前のないまま描くと、1回だけ知らせる", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = render(<OtpInput value="" onChange={() => {}} />);
    rerender(<OtpInput value="1" onChange={() => {}} />);
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  it("disabled のときは、入力欄を押せなくし、入った数字は枠に残す", () => {
    const { container } = render(<OtpInput aria-label="確認のコード" value="482" onChange={() => {}} disabled />);
    expect(screen.getByRole<HTMLInputElement>("textbox", { name: "確認のコード" }).disabled).toBe(true);
    expect(boxes(container).map(box => box.textContent)).toEqual(["4", "8", "2", "", "", ""]);
  });

  it("桁数が1でも、1つの枠で入力でき、2桁目以降は切る", () => {
    const onChange = vi.fn();
    const { container } = render(<OtpInput aria-label="確認のコード" value="" onChange={onChange} length={1} />);
    expect(boxes(container)).toHaveLength(1);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "78" } });
    expect(onChange).toHaveBeenLastCalledWith("7");
  });

  it("aria-invalid を入力欄に付け、外すと消える", () => {
    const { rerender } = render(<OtpInput aria-label="確認のコード" value="" onChange={() => {}} aria-invalid />);
    expect(screen.getByRole("textbox", { name: "確認のコード" }).getAttribute("aria-invalid")).toBe("true");
    rerender(<OtpInput aria-label="確認のコード" value="" onChange={() => {}} />);
    expect(screen.getByRole("textbox", { name: "確認のコード" }).hasAttribute("aria-invalid")).toBe(false);
  });
});
