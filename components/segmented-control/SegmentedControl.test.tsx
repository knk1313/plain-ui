import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { Segment, SegmentedControl, type SegmentedControlProps } from "./index.js";

// 選択を外の状態で持つ
function ViewSwitch({ onChange, ...props }: Partial<SegmentedControlProps>) {
  const [view, setView] = useState("table");
  return (
    <SegmentedControl
      aria-label="表示の形式"
      value={view}
      onChange={value => {
        setView(value);
        onChange?.(value);
      }}
      {...props}
    >
      <Segment value="table">表</Segment>
      <Segment value="list">一覧</Segment>
      <Segment value="board">ボード</Segment>
    </SegmentedControl>
  );
}

const segment = (name: string) => screen.getByRole("radio", { name }) as HTMLInputElement;

describe("SegmentedControl と Segment", () => {
  afterEach(() => vi.restoreAllMocks());

  it("radiogroup に名前を付け、選択肢をネイティブのラジオにして、同じ name で結ぶ", () => {
    render(<ViewSwitch />);
    expect(screen.getByRole("radiogroup", { name: "表示の形式" })).toBeTruthy();
    expect(segment("表").type).toBe("radio");
    expect(segment("表").name).toBeTruthy();
    expect(segment("一覧").name).toBe(segment("表").name);
  });

  it("同じ画面の2つのグループは、別の name にする", () => {
    render(
      <>
        <ViewSwitch aria-label="表示の形式" />
        <ViewSwitch aria-label="もう1つ" />
      </>,
    );
    const [first, second] = screen.getAllByRole("radio", { name: "表" }) as HTMLInputElement[];
    expect(first!.name).not.toBe(second!.name);
  });

  it("value の選択肢だけを選び、押すと onChange をその value で呼ぶ", () => {
    const onChange = vi.fn();
    render(<ViewSwitch onChange={onChange} />);
    expect(segment("表").checked).toBe(true);
    expect(segment("一覧").checked).toBe(false);
    fireEvent.click(screen.getByText("一覧"));
    expect(onChange).toHaveBeenCalledWith("list");
    expect(segment("一覧").checked).toBe(true);
    expect(segment("表").checked).toBe(false);
  });

  it("選んでも、文字の太さと余白のクラスを変えない", () => {
    render(<ViewSwitch />);
    const before = segment("一覧").closest("label")!.className;
    fireEvent.click(segment("一覧"));
    const after = segment("一覧").closest("label")!.className;
    for (const cls of ["font-medium", "px-4", "h-9"]) {
      expect(before).toContain(cls);
      expect(after).toContain(cls);
    }
    expect(after).not.toContain("font-semibold");
  });

  it("押せる範囲を、見た目の36pxから上下に4pxずつ広げて44pxにする", () => {
    render(<ViewSwitch />);
    expect(segment("表").closest("label")!.className).toContain("h-9");
    expect(segment("表").className).toContain("-inset-y-1");
  });

  it("disabled で、すべての選択肢を押せなくする", () => {
    render(<ViewSwitch disabled />);
    for (const name of ["表", "一覧", "ボード"]) expect(segment(name).disabled).toBe(true);
  });

  it("Segment の disabled で、その選択肢だけを押せなくする", () => {
    render(
      <SegmentedControl aria-label="表示の形式" value="table" onChange={() => {}}>
        <Segment value="table">表</Segment>
        <Segment value="list" disabled>
          一覧
        </Segment>
      </SegmentedControl>,
    );
    expect(segment("表").disabled).toBe(false);
    expect(segment("一覧").disabled).toBe(true);
  });

  it("アイコンだけの選択肢は、aria-label を名前にする", () => {
    render(
      <SegmentedControl aria-label="表示の形式" value="table" onChange={() => {}}>
        <Segment value="table" aria-label="表" icon={<svg aria-hidden="true" />} />
        <Segment value="list" aria-label="一覧" icon={<svg aria-hidden="true" />} />
      </SegmentedControl>,
    );
    expect(segment("表").checked).toBe(true);
    expect(segment("一覧").closest("label")!.className).toContain("w-11");
  });

  it("アイコンだけの選択肢は、aria-label と同じ名前のツールチップを結ぶ。文言のある選択肢には結ばない", () => {
    render(
      <SegmentedControl aria-label="表示の形式" value="table" onChange={() => {}}>
        <Segment value="table" aria-label="表" icon={<svg aria-hidden="true" />} />
        <Segment value="list" icon={<svg aria-hidden="true" />}>一覧</Segment>
      </SegmentedControl>,
    );
    const tip = document.getElementById(segment("表").getAttribute("aria-describedby")!);
    expect(tip?.getAttribute("role")).toBe("tooltip");
    expect(tip?.textContent).toBe("表");
    expect(segment("一覧").hasAttribute("aria-describedby")).toBe(false);
    expect(screen.getAllByRole("tooltip", { hidden: true })).toHaveLength(1);
  });

  it("名前のないグループ、名前のないアイコンだけの選択肢、2〜5個から外れた数を、開発時に知らせる", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <SegmentedControl value="table" onChange={() => {}}>
        <Segment value="table" icon={<svg aria-hidden="true" />} />
      </SegmentedControl>,
    );
    const messages = warn.mock.calls.map(call => String(call[0]));
    expect(messages.some(m => m.includes("aria-label か aria-labelledby"))).toBe(true);
    expect(messages.some(m => m.includes("2〜5個"))).toBe(true);
    expect(messages.some(m => m.includes("アイコンだけの選択肢"))).toBe(true);
  });

  it("Segment を SegmentedControl の外に置くと、分かる文で落とす", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Segment value="table">表</Segment>)).toThrow("SegmentedControl の中に置く");
  });

  it("value がどの選択肢とも合わないときは、どれも選ばない", () => {
    render(
      <SegmentedControl aria-label="表示の形式" value="none" onChange={() => {}}>
        <Segment value="table">表</Segment>
        <Segment value="list">一覧</Segment>
      </SegmentedControl>,
    );
    expect(segment("表").checked).toBe(false);
    expect(segment("一覧").checked).toBe(false);
  });

  it("選択中の選択肢を押し直しても、onChange を呼ばない", () => {
    const onChange = vi.fn();
    render(<ViewSwitch onChange={onChange} />);
    fireEvent.click(segment("表"));
    expect(onChange).not.toHaveBeenCalled();
  });

  it("ひどく長い文言でも、名前をそのまま持つ", () => {
    const long = "ドキュメントを更新日の新しい順に、表で並べる".repeat(5);
    render(
      <SegmentedControl aria-label="表示の形式" value="table" onChange={() => {}}>
        <Segment value="table">{long}</Segment>
        <Segment value="list">一覧</Segment>
      </SegmentedControl>,
    );
    expect(segment(long)).toBeTruthy();
  });
});
