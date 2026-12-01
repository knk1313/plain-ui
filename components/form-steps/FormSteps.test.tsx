import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { FormSteps } from "./FormSteps.js";

const steps = ["共有する相手", "共有の範囲", "確認"];

// 今の手順を外の状態で持ち、進む・戻るのボタンを使う側で置く
function ShareSteps({ initial = 0 }: { initial?: number }) {
  const [step, setStep] = useState(initial);
  return (
    <FormSteps steps={steps} current={step}>
      <button type="button" onClick={() => setStep(s => s - 1)}>前の手順に戻る</button>
      <button type="button" onClick={() => setStep(s => s + 1)}>次の手順へ進む</button>
    </FormSteps>
  );
}

const currentItems = () => screen.getAllByRole("listitem").filter(item => item.getAttribute("aria-current") === "step");

describe("FormSteps", () => {
  it("手順の名前を、名前の付いた順序つきの一覧で並べる", () => {
    render(<ShareSteps />);
    const list = screen.getByRole("list", { name: "手順" });
    expect(list.tagName).toBe("OL");
    expect(screen.getAllByRole("listitem").map(item => item.textContent)).toEqual(["1共有する相手（今の手順）", "2共有の範囲", "3確認"]);
  });

  it("今の手順にだけ aria-current=\"step\" を付ける", () => {
    render(<ShareSteps initial={1} />);
    expect(currentItems().map(item => item.textContent)).toEqual(["2共有の範囲（今の手順）"]);
  });

  it("一覧の中でも、今の手順にだけ「（今の手順）」と文字で書き、読み上げでは aria-current に任せる", () => {
    render(<ShareSteps initial={1} />);
    const marks = screen.getAllByText("（今の手順）");
    expect(marks).toHaveLength(1);
    expect(marks[0].closest("li")?.getAttribute("aria-current")).toBe("step");
    expect(marks[0].getAttribute("aria-hidden")).toBe("true");
  });

  it("見出しに、今の手順と手順の数を文字で書く", () => {
    render(<ShareSteps initial={1} />);
    const heading = screen.getByRole("heading", { level: 2, name: "手順2/3：共有の範囲" });
    expect(heading.tabIndex).toBe(-1);
  });

  it("level で見出しの階層を選ぶ", () => {
    render(<FormSteps steps={steps} current={0} level={3}>中身</FormSteps>);
    expect(screen.getByRole("heading", { level: 3, name: "手順1/3：共有する相手" })).toBeTruthy();
  });

  it("最初に描いたときは、フォーカスを動かさない", () => {
    render(<ShareSteps />);
    expect(document.activeElement).toBe(document.body);
  });

  it("手順を進めたら、新しい手順の見出しへフォーカスを移す", () => {
    render(<ShareSteps />);
    const next = screen.getByRole("button", { name: "次の手順へ進む" });
    next.focus();
    fireEvent.click(next);
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "手順2/3：共有の範囲" }));
    expect(currentItems().map(item => item.textContent)).toEqual(["2共有の範囲（今の手順）"]);
  });

  it("一覧の中でも、今の手順にだけ「（今の手順）」と文字で書き、読み上げでは aria-current に任せる", () => {
    render(<ShareSteps initial={1} />);
    const marks = screen.getAllByText("（今の手順）");
    expect(marks).toHaveLength(1);
    expect(marks[0].closest("li")?.getAttribute("aria-current")).toBe("step");
    expect(marks[0].getAttribute("aria-hidden")).toBe("true");
  });

  it("前の手順に戻ったときも、その手順の見出しへフォーカスを移す", () => {
    render(<ShareSteps initial={2} />);
    fireEvent.click(screen.getByRole("button", { name: "前の手順に戻る" }));
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "手順2/3：共有の範囲" }));
  });

  it("同じ手順のまま描き直しても、フォーカスを動かさない", () => {
    const { rerender } = render(<FormSteps steps={steps} current={0}><input aria-label="メールアドレス" /></FormSteps>);
    const input = screen.getByRole("textbox", { name: "メールアドレス" });
    input.focus();
    rerender(<FormSteps steps={steps} current={0}><input aria-label="メールアドレス" /></FormSteps>);
    expect(document.activeElement).toBe(input);
  });

  it("範囲の外の手順は、最初か最後の手順に寄せる", () => {
    const { rerender } = render(<FormSteps steps={steps} current={5}>中身</FormSteps>);
    expect(screen.getByRole("heading", { name: "手順3/3：確認" })).toBeTruthy();
    rerender(<FormSteps steps={steps} current={-1}>中身</FormSteps>);
    expect(screen.getByRole("heading", { name: "手順1/3：共有する相手" })).toBeTruthy();
  });
});
