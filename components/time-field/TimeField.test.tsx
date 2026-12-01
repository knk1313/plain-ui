import { fireEvent, render, screen } from "@testing-library/react";
import { TimeField } from "./index.js";
import { Field } from "../field/Field.js";

// jsdom は type="time" の役割を持たないため、ラベルで取る
const timeField = (name: RegExp | string) => screen.getByLabelText<HTMLInputElement>(name);

describe("TimeField", () => {
  it("ネイティブの type=time にし、文字を text-base、押せる範囲を44px以上にする", () => {
    render(<TimeField aria-label="開始の時刻" />);
    const input = timeField("開始の時刻");
    expect(input.type).toBe("time");
    expect(input.className).toContain("text-base");
    expect(input.className).toContain("min-h-11");
  });

  it("min、max、step をそのまま渡す", () => {
    render(<TimeField aria-label="開始の時刻" min="09:00" max="18:00" step={900} />);
    const input = timeField("開始の時刻");
    expect(input.min).toBe("09:00");
    expect(input.max).toBe("18:00");
    expect(input.step).toBe("900");
  });

  it("入力した時刻を、HH:mm の文字列で onChange に渡す", () => {
    const onChange = vi.fn();
    render(<TimeField aria-label="開始の時刻" value="" onChange={e => onChange(e.target.value)} />);
    fireEvent.change(timeField("開始の時刻"), { target: { value: "14:05" } });
    expect(onChange).toHaveBeenCalledWith("14:05");
  });

  it("Field と組み合わせると、ラベル、必須、エラー、補足の説明を結び付ける", () => {
    render(
      <Field id="start-time" label="開始の時刻" required error="18:00より前の時刻を入力してください。" description="9:00から18:00の間で、15分単位で入力してください。">
        <TimeField min="09:00" max="18:00" />
      </Field>,
    );
    const input = timeField(/開始の時刻/);
    expect(input.type).toBe("time");
    expect(input.required).toBe(true);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-describedby")).toBe("start-time-error start-time-description");
  });

  it("無効にすると、入力できない", () => {
    render(<TimeField aria-label="開始の時刻" disabled />);
    expect(timeField("開始の時刻").disabled).toBe(true);
  });
});
