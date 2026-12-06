import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { installPopoverPolyfill } from "../../test/popover.js";
import { ModelEffort, type ModelEffortProps, type ModelOption } from "./ModelEffort.js";

installPopoverPolyfill();

// 開くボタンを押して、中の選択肢を出す
function open() {
  const button = screen.getAllByRole("button")[0]!;
  act(() => {
    button.focus();
    fireEvent.click(button);
  });
}

const levels = [
  { value: "low", label: "低" },
  { value: "high", label: "高" },
];
const models: ModelOption[] = [
  { value: "a", label: "モデルA", provider: "提供元A", efforts: levels, defaultEffort: "high" },
  { value: "b", label: "モデルB", efforts: [{ value: "max", label: "最高" }] },
  { value: "c", label: "モデルC" },
  { value: "d", label: "モデルD", disabled: true, description: "上限" },
];

function Picker(props: Partial<ModelEffortProps> & { onChanged?: (state: { model?: string; effort?: string }) => void }) {
  const { onChanged, ...rest } = props;
  const [model, setModel] = useState<string | undefined>("a");
  const [effort, setEffort] = useState<string | undefined>("low");
  onChanged?.({ model, effort });
  return <ModelEffort models={models} model={model} onModelChange={setModel} effort={effort} onEffortChange={setEffort} {...rest} />;
}

describe("ModelEffort", () => {
  it("開くボタンの名前に、いまのモデルと推論強度を書く", () => {
    render(<Picker />);
    expect(screen.getByRole("button", { name: "モデルA・低" })).toBeTruthy();
  });

  it("推論強度を選べないモデルでは、モデルの名前だけを書き、選べない理由を文で伝える", () => {
    render(<Picker />);
    open();
    fireEvent.click(screen.getByRole("radio", { name: /モデルC/ }));
    expect(screen.getByRole("button", { name: "モデルC" })).toBeTruthy();
    expect(screen.queryByRole("group", { name: "推論強度" })).toBeNull();
    expect(screen.getByText("このモデルでは、推論強度を選べません。")).toBeTruthy();
  });

  it("モデルを替えたとき、いまの推論強度が使えなければ、そのモデルの既定に替える", () => {
    const states: { model?: string; effort?: string }[] = [];
    render(<Picker onChanged={state => states.push(state)} />);
    open();
    fireEvent.click(screen.getByRole("radio", { name: /モデルB/ }));
    expect(states.at(-1)).toEqual({ model: "b", effort: "max" });
  });

  it("モデルを替えても、いまの推論強度が使えるなら残す", () => {
    const states: { model?: string; effort?: string }[] = [];
    render(
      <Picker
        onChanged={state => states.push(state)}
        models={[...models, { value: "e", label: "モデルE", efforts: levels, defaultEffort: "high" }]}
      />,
    );
    open();
    fireEvent.click(screen.getByRole("radio", { name: /モデルE/ }));
    expect(states.at(-1)).toEqual({ model: "e", effort: "low" });
  });

  it("選べないモデルに替えたとき、推論強度を外す", () => {
    const states: { model?: string; effort?: string }[] = [];
    render(<Picker onChanged={state => states.push(state)} />);
    open();
    fireEvent.click(screen.getByRole("radio", { name: /モデルC/ }));
    expect(states.at(-1)).toEqual({ model: "c", effort: undefined });
  });

  it("推論強度を選ぶと onEffortChange を呼ぶ", () => {
    const onEffortChange = vi.fn();
    render(<ModelEffort models={models} model="a" onModelChange={() => {}} effort="low" onEffortChange={onEffortChange} />);
    open();
    fireEvent.click(screen.getByRole("radio", { name: "高" }));
    expect(onEffortChange).toHaveBeenCalledWith("high");
  });

  it("disabled のモデルは選べず、理由を名前の下に出す", () => {
    render(<Picker />);
    open();
    const radio = screen.getByRole("radio", { name: /モデルD/ }) as HTMLInputElement;
    expect(radio.disabled).toBe(true);
    expect(screen.getByText("上限")).toBeTruthy();
  });

  it("未設定のときは「モデルを選ぶ」と書き、推論強度の欄を出さない", () => {
    render(<ModelEffort models={models} onModelChange={() => {}} onEffortChange={() => {}} />);
    open();
    expect(screen.getByRole("button", { name: "モデルを選ぶ" })).toBeTruthy();
    expect(screen.queryByRole("group", { name: "推論強度" })).toBeNull();
  });

  it("読み込み中は処理中のボタンにし、押せない", () => {
    render(<ModelEffort models={[]} loading onModelChange={() => {}} onEffortChange={() => {}} />);
    expect(screen.getByRole("button", { name: /モデルを読み込み中/ }).getAttribute("aria-disabled")).toBe("true");
  });

  it("モデルが0件のときは、押せないボタンで伝える", () => {
    render(<ModelEffort models={[]} onModelChange={() => {}} onEffortChange={() => {}} />);
    expect(screen.getByRole("button", { name: "選べるモデルがありません" }).getAttribute("aria-disabled")).toBe("true");
  });

  it("disabled のときは、いまの選択を残して押せなくする", () => {
    render(<Picker disabled />);
    expect(screen.getByRole("button", { name: "モデルA・低" }).getAttribute("aria-disabled")).toBe("true");
  });
});
