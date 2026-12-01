import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { Radio, RadioGroup, type RadioGroupProps } from "./index.js";

function Visibility(props: Partial<RadioGroupProps>) {
  return (
    <RadioGroup legend="共有の範囲" name="visibility" {...props}>
      <Radio value="private">自分だけ</Radio>
      <Radio value="team">チームのメンバー</Radio>
    </RadioGroup>
  );
}

const radio = (name: string) => screen.getByRole("radio", { name }) as HTMLInputElement;

describe("RadioGroup と Radio", () => {
  it("fieldset と legend でグループに名前を付け、name を子に配る", () => {
    render(<Visibility />);
    expect(screen.getByRole("group", { name: "共有の範囲" }).tagName).toBe("FIELDSET");
    expect(radio("自分だけ").name).toBe("visibility");
    expect(radio("チームのメンバー").name).toBe("visibility");
    expect(radio("自分だけ").type).toBe("radio");
  });

  it("選択肢の文言を押すと選べ、行の高さを44px以上にする", () => {
    render(<Visibility />);
    fireEvent.click(screen.getByText("チームのメンバー"));
    expect(radio("チームのメンバー").checked).toBe(true);
    expect(radio("チームのメンバー").closest("label")?.className).toContain("min-h-11");
  });

  it("defaultValue で初めの選択を決める", () => {
    render(<Visibility defaultValue="team" />);
    expect(radio("チームのメンバー").checked).toBe(true);
    expect(radio("自分だけ").checked).toBe(false);
  });

  it("value を渡すと、選択を使う側で持ち、onChange を選んだ value で呼ぶ", () => {
    const onChange = vi.fn();
    function Controlled() {
      const [value, setValue] = useState("private");
      return (
        <Visibility
          value={value}
          onChange={next => {
            setValue(next);
            onChange(next);
          }}
        />
      );
    }
    render(<Controlled />);
    expect(radio("自分だけ").checked).toBe(true);
    fireEvent.click(radio("チームのメンバー"));
    expect(onChange).toHaveBeenCalledWith("team");
    expect(radio("チームのメンバー").checked).toBe(true);
    expect(radio("自分だけ").checked).toBe(false);
  });

  it("required で、legend に「必須」と書き、Radio に required を付ける", () => {
    render(<Visibility required />);
    expect(screen.getByRole("group", { name: "共有の範囲（必須）" })).toBeTruthy();
    expect(radio("自分だけ").required).toBe(true);
  });

  it("error を渡している間だけ、グループからエラーを指し、Radio に aria-invalid を付ける", () => {
    const { rerender } = render(<Visibility error="共有の範囲を選択してください。" />);
    const group = screen.getByRole("group", { name: "共有の範囲" });
    const errorId = group.getAttribute("aria-describedby");
    expect(errorId).toBeTruthy();
    expect(document.getElementById(errorId!)?.textContent).toBe("共有の範囲を選択してください。");
    expect(radio("自分だけ").getAttribute("aria-invalid")).toBe("true");

    rerender(<Visibility />);
    expect(group.hasAttribute("aria-describedby")).toBe(false);
    expect(radio("自分だけ").hasAttribute("aria-invalid")).toBe(false);
    expect(screen.queryByText("共有の範囲を選択してください。")).toBeNull();
  });

  it("エラーがないときも、読み上げの領域を置いておき、エラーを出しても同じ要素を使う", () => {
    const { container, rerender } = render(<Visibility />);
    const region = container.querySelector("[aria-live]");
    expect(region).toBeTruthy();
    expect(region?.textContent).toBe("");
    rerender(<Visibility error="共有の範囲を選択してください。" />);
    expect(container.querySelector("[aria-live]")).toBe(region);
    expect(region?.textContent).toBe("共有の範囲を選択してください。");
  });

  it("disabled のグループでは、すべての Radio を押せなくする", () => {
    render(<Visibility disabled />);
    expect(radio("自分だけ").matches(":disabled")).toBe(true);
    expect(radio("チームのメンバー").matches(":disabled")).toBe(true);
  });
});
