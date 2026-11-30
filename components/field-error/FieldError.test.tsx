import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { FieldError } from "./FieldError.js";

describe("FieldError", () => {
  afterEach(() => vi.useRealTimers());

  it("id を付けて、danger-text の文字で描く", () => {
    render(<FieldError id="title-error">255文字以内で入力してください。</FieldError>);
    const el = screen.getByText("255文字以内で入力してください。").closest("p")!;
    expect(el.id).toBe("title-error");
    expect(el.className).toContain("text-danger-text");
  });

  it("エラーがないときも、aria-live=polite の領域だけを置く", () => {
    const { container } = render(<FieldError id="title-error" />);
    const region = container.firstElementChild!;
    expect(region.getAttribute("aria-live")).toBe("polite");
    expect(region.textContent).toBe("");
    expect(document.getElementById("title-error")).toBeNull();
  });

  it("出たエラーを、最初からある領域の中に描く", () => {
    const { container, rerender } = render(<FieldError id="title-error" />);
    const region = container.firstElementChild!;
    rerender(<FieldError id="title-error">タイトルを入力してください。</FieldError>);
    expect(container.firstElementChild).toBe(region);
    expect(region.contains(document.getElementById("title-error"))).toBe(true);
  });

  it("消えたときは、見えない文言で直ったことを伝え、少し後に外す", () => {
    vi.useFakeTimers();
    const { container, rerender } = render(<FieldError id="title-error">タイトルを入力してください。</FieldError>);
    rerender(<FieldError id="title-error" />);
    const region = container.firstElementChild!;
    expect(region.textContent).toBe("エラーが直りました。");
    act(() => vi.advanceTimersByTime(3000));
    expect(region.textContent).toBe("");
  });

  function Form() {
    const [error, setError] = useState<string>();
    return (
      <form
        onSubmit={e => {
          e.preventDefault();
          setError("タイトルを入力してください。");
        }}
      >
        <input aria-label="タイトル" onChange={e => setError(e.target.value ? undefined : "タイトルを入力してください。")} />
        <FieldError id="title-error">{error}</FieldError>
        <button type="submit">保存する</button>
      </form>
    );
  }

  it("送信したときに出たエラーは読ませず、次に入力したら読み上げを戻す", () => {
    const { container } = render(<Form />);
    const region = container.querySelector("form > div")!;
    fireEvent.submit(container.querySelector("form")!);
    expect(region.getAttribute("aria-live")).toBe("off");
    expect(document.getElementById("title-error")!.textContent).toBe("タイトルを入力してください。");
    fireEvent.change(screen.getByLabelText("タイトル"), { target: { value: "議事録" } });
    expect(region.getAttribute("aria-live")).toBe("polite");
    expect(region.textContent).toBe("エラーが直りました。");
  });
});
