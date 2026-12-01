import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { Switch } from "./index.js";
import { Label } from "../label/index.js";

// 設定の値を外の状態で持つ
function NotifySetting({ initial = false, onChange }: { initial?: boolean; onChange?: (checked: boolean) => void }) {
  const [checked, setChecked] = useState(initial);
  return (
    <div>
      <Label htmlFor="notify-email">メールで通知する</Label>
      <Switch
        id="notify-email"
        checked={checked}
        onChange={value => {
          setChecked(value);
          onChange?.(value);
        }}
      />
    </div>
  );
}

const toggle = () => screen.getByRole("switch", { name: "メールで通知する" });

describe("Switch", () => {
  afterEach(() => vi.restoreAllMocks());

  it("role=switch の type=button で、checked を aria-checked で伝える", () => {
    const { rerender } = render(<Switch checked={false} onChange={() => {}} aria-label="メールで通知する" />);
    expect(toggle()).toHaveProperty("type", "button");
    expect(toggle().getAttribute("aria-checked")).toBe("false");
    rerender(<Switch checked onChange={() => {}} aria-label="メールで通知する" />);
    expect(toggle().getAttribute("aria-checked")).toBe("true");
  });

  it("押すと、切り替えた後の値で onChange を呼ぶ", () => {
    const onChange = vi.fn();
    render(<NotifySetting onChange={onChange} />);
    fireEvent.click(toggle());
    expect(onChange).toHaveBeenLastCalledWith(true);
    expect(toggle().getAttribute("aria-checked")).toBe("true");
    fireEvent.click(toggle());
    expect(onChange).toHaveBeenLastCalledWith(false);
    expect(toggle().getAttribute("aria-checked")).toBe("false");
  });

  it("<Label htmlFor> で名前が付き、ラベルを押しても切り替わる", () => {
    const onChange = vi.fn();
    render(<NotifySetting onChange={onChange} />);
    fireEvent.click(screen.getByText("メールで通知する"));
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it("checked を変えない使う側では、押しても aria-checked は変わらない", () => {
    const onChange = vi.fn();
    render(<Switch checked={false} onChange={onChange} aria-label="メールで通知する" />);
    fireEvent.click(toggle());
    expect(onChange).toHaveBeenCalledWith(true);
    expect(toggle().getAttribute("aria-checked")).toBe("false");
  });

  it("disabled のときは onChange を呼ばない", () => {
    const onChange = vi.fn();
    render(<Switch checked={false} onChange={onChange} disabled aria-label="メールで通知する" />);
    fireEvent.click(toggle());
    expect(onChange).not.toHaveBeenCalled();
  });

  it("onClick で preventDefault したときは onChange を呼ばない", () => {
    const onChange = vi.fn();
    render(<Switch checked={false} onChange={onChange} onClick={event => event.preventDefault()} aria-label="メールで通知する" />);
    fireEvent.click(toggle());
    expect(onChange).not.toHaveBeenCalled();
  });

  it("押せる範囲を44px以上にし、つまみを rounded-full で描き、動きを減らす設定で止める", () => {
    render(<Switch checked={false} onChange={() => {}} aria-label="メールで通知する" />);
    // 溝は h-6 w-11（24×44px）。::after を上下に12px、左右に2px（border-2 の分）広げて44×44pxにする
    expect(toggle().className).toMatch(/h-6 w-11 .*after:-inset-x-0\.5 after:-inset-y-3/);
    const thumb = toggle().querySelector("span")!;
    expect(thumb.className).toContain("rounded-full");
    expect(thumb.className).toContain("motion-reduce:transition-none");
    expect(thumb.getAttribute("aria-hidden")).toBe("true");
  });

  it("オンとオフで溝の幅を変えず、つまみの位置で示す", () => {
    const { rerender } = render(<Switch checked={false} onChange={() => {}} aria-label="メールで通知する" />);
    const off = toggle().className;
    rerender(<Switch checked onChange={() => {}} aria-label="メールで通知する" />);
    // クラスは aria-checked で切り替えるので、オンとオフで同じになる
    expect(toggle().className).toBe(off);
    expect(toggle().querySelector("span")!.className).toContain("group-aria-checked:translate-x-5");
  });

  it("名前がないときだけ、console.warn で1回知らせる", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender, unmount } = render(<Switch checked={false} onChange={() => {}} />);
    rerender(<Switch checked onChange={() => {}} />);
    expect(warn).toHaveBeenCalledTimes(1);
    unmount();
    warn.mockClear();
    render(<NotifySetting />);
    render(<Switch checked={false} onChange={() => {}} aria-label="コメントを通知する" />);
    expect(warn).not.toHaveBeenCalled();
  });

  it("disabled のときも、今の状態を aria-checked で伝える", () => {
    render(<Switch checked onChange={() => {}} disabled aria-label="メールで通知する" />);
    expect(toggle().getAttribute("aria-checked")).toBe("true");
    expect((toggle() as HTMLButtonElement).disabled).toBe(true);
  });

  it("onClick を渡しても、押したときに両方を呼ぶ", () => {
    const onChange = vi.fn();
    const onClick = vi.fn();
    render(<Switch checked={false} onChange={onChange} onClick={onClick} aria-label="メールで通知する" />);
    fireEvent.click(toggle());
    expect(onClick).toHaveBeenCalledOnce();
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it("ひどく長い aria-label でも、名前をそのまま持つ", () => {
    const long = "週次の定例の議事録が更新されたときに、メールで通知する".repeat(5);
    render(<Switch checked={false} onChange={() => {}} aria-label={long} />);
    expect(screen.getByRole("switch", { name: long })).toBeTruthy();
  });
});
