import { fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { Input } from "./Input.js";

describe("Input", () => {
  it("文字を text-base にし、押せる範囲を44px以上にする", () => {
    render(<Input aria-label="タイトル" />);
    const { className } = screen.getByRole("textbox");
    expect(className).toContain("text-base");
    expect(className).toContain("min-h-11");
  });

  it("ref で input の要素を受け取れる", () => {
    const ref = createRef<HTMLInputElement>();
    render(<Input ref={ref} aria-label="タイトル" />);
    expect(ref.current).toBe(screen.getByRole("textbox"));
  });

  it("type を省いたときは text になり、内容に合わせて type、inputMode、autoComplete を渡せる", () => {
    render(
      <>
        <Input aria-label="タイトル" />
        <Input aria-label="メールアドレス" type="email" autoComplete="email" />
        <Input aria-label="郵便番号" inputMode="numeric" autoComplete="postal-code" />
      </>,
    );
    expect(screen.getByRole("textbox", { name: "タイトル" }).getAttribute("type")).toBe("text");
    const email = screen.getByRole("textbox", { name: "メールアドレス" });
    expect(email.getAttribute("type")).toBe("email");
    expect(email.getAttribute("autocomplete")).toBe("email");
    const postal = screen.getByRole("textbox", { name: "郵便番号" });
    expect(postal.getAttribute("inputmode")).toBe("numeric");
    expect(postal.getAttribute("autocomplete")).toBe("postal-code");
  });

  it("入力すると onChange で値を受け取れる", () => {
    const onChange = vi.fn();
    render(<Input aria-label="タイトル" onChange={onChange} />);
    const input = screen.getByRole<HTMLInputElement>("textbox", { name: "タイトル" });
    fireEvent.change(input, { target: { value: "週次の定例" } });
    expect(onChange).toHaveBeenCalledOnce();
    expect(input.value).toBe("週次の定例");
  });

  it("aria-invalid を渡すと、エラーの状態を読み上げに伝え、枠線を danger-icon にする", () => {
    render(<Input aria-label="タイトル" aria-invalid="true" aria-describedby="title-error" />);
    const input = screen.getByRole("textbox", { name: "タイトル" });
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-describedby")).toBe("title-error");
    expect(input.className).toContain("aria-invalid:border-danger-icon");
  });

  it("disabled のときは無効の属性を付け、フォーカスの輪の見た目は残す", () => {
    render(<Input aria-label="タイトル" disabled />);
    const input = screen.getByRole("textbox", { name: "タイトル" });
    expect((input as HTMLInputElement).disabled).toBe(true);
    expect(input.className).toContain("disabled:opacity-50");
    expect(input.className).toContain("focus-visible:ring-2");
  });

  it("キーボードでフォーカスできる", () => {
    render(<Input aria-label="タイトル" />);
    const input = screen.getByRole("textbox", { name: "タイトル" });
    input.focus();
    expect(document.activeElement).toBe(input);
  });
});
