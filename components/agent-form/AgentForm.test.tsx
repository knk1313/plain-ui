import { act, fireEvent, render, screen } from "@testing-library/react";
import { AgentForm } from "./AgentForm.js";

const tools = [
  { value: "web-search", label: "ウェブ検索" },
  { value: "files", label: "ファイルを読む" },
];

const fill = (label: RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe("AgentForm", () => {
  it("見出しで区切ったまとまりに、名前、指示、使わせる道具を並べる", () => {
    render(<AgentForm tools={tools} onSubmit={() => {}} />);
    expect(screen.getByRole("heading", { level: 2, name: "基本の情報" })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 2, name: "道具" })).toBeTruthy();
    expect(screen.getByRole("textbox", { name: /名前/ })).toBeTruthy();
    expect(screen.getByRole("textbox", { name: /指示/ })).toBeTruthy();
    expect(screen.getByRole("group", { name: "使わせる道具" })).toBeTruthy();
    expect(screen.getAllByRole("checkbox")).toHaveLength(2);
  });

  it("道具が0件なら、道具のまとまりを出さない", () => {
    render(<AgentForm tools={[]} onSubmit={() => {}} />);
    expect(screen.queryByRole("heading", { name: "道具" })).toBeNull();
  });

  it("必須の項目が空のまま送ると、送らずに、エラーとまとめを出し、最初の項目へフォーカスを移す", () => {
    const onSubmit = vi.fn();
    render(<AgentForm tools={tools} onSubmit={onSubmit} />);
    fireEvent.click(screen.getByRole("button", { name: "エージェントを作る" }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getAllByText("名前を入力してください。").length).toBeGreaterThan(0);
    expect(screen.getAllByText("指示を入力してください。").length).toBeGreaterThan(0);
    expect(screen.getByText("2件の入力を直してください。")).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: /名前/ }));
  });

  it("エラーの出た項目は、直したらすぐにエラーを消す", () => {
    render(<AgentForm tools={tools} onSubmit={() => {}} />);
    const name = screen.getByRole("textbox", { name: /名前/ });
    fireEvent.blur(name);
    expect(name.getAttribute("aria-invalid")).toBe("true");
    fill(/名前/, "議事録の係");
    expect(name.getAttribute("aria-invalid")).toBeNull();
  });

  it("値を道具の並びの順でそろえて onSubmit に渡し、終わるまで送信中にする", async () => {
    let resolve: () => void = () => {};
    const onSubmit = vi.fn(() => new Promise<void>(r => (resolve = r)));
    render(<AgentForm tools={tools} onSubmit={onSubmit} />);
    fill(/名前/, "議事録の係");
    fill(/指示/, "決まったことをまとめる");
    fireEvent.click(screen.getByRole("checkbox", { name: "ファイルを読む" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "ウェブ検索" }));
    fireEvent.click(screen.getByRole("button", { name: "エージェントを作る" }));
    expect(onSubmit).toHaveBeenCalledWith({ name: "議事録の係", instructions: "決まったことをまとめる", tools: ["web-search", "files"] });
    expect(screen.getByRole("button", { name: /作成中/ })).toBeTruthy();
    await act(async () => resolve());
    expect(screen.getByRole("button", { name: "エージェントを作る" })).toBeTruthy();
  });

  it("最初の値を入れて描く", () => {
    render(
      <AgentForm
        tools={tools}
        defaultValues={{ name: "議事録の係", instructions: "まとめる", tools: ["files"] }}
        submitLabel="変更を保存する"
        onSubmit={() => {}}
      />,
    );
    expect((screen.getByRole("textbox", { name: /名前/ }) as HTMLInputElement).value).toBe("議事録の係");
    expect((screen.getByRole("checkbox", { name: "ファイルを読む" }) as HTMLInputElement).checked).toBe(true);
    expect(screen.getByRole("button", { name: "変更を保存する" })).toBeTruthy();
  });

  it("サーバーの返したエラーを項目に出し、失敗したらもう一度送れることを書く", async () => {
    const onSubmit = vi.fn().mockResolvedValueOnce({ name: "同じ名前のエージェントがあります。別の名前を入力してください。" }).mockRejectedValueOnce(new Error("x"));
    render(<AgentForm tools={tools} onSubmit={onSubmit} />);
    fill(/名前/, "議事録の係");
    fill(/指示/, "まとめる");
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "エージェントを作る" })));
    expect(screen.getByText("同じ名前のエージェントがあります。別の名前を入力してください。")).toBeTruthy();
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "エージェントを作る" })));
    expect(screen.getByText("エージェントを作れませんでした。時間をおいてもう一度送信してください。")).toBeTruthy();
  });

  it("サーバーの返したエラーは、値を変えずに項目から離れても残し、値を変えたら消す", async () => {
    render(<AgentForm tools={tools} onSubmit={async () => ({ name: "同じ名前のエージェントがあります。別の名前を入力してください。" })} />);
    fill(/名前/, "議事録の係");
    fill(/指示/, "まとめる");
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "エージェントを作る" })));
    const name = screen.getByRole("textbox", { name: /名前/ });
    expect(document.activeElement).toBe(name);
    act(() => screen.getByRole("textbox", { name: /指示/ }).focus());
    expect(name.getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByText("同じ名前のエージェントがあります。別の名前を入力してください。")).toBeTruthy();
    fill(/名前/, "議事録の係2");
    expect(name.getAttribute("aria-invalid")).toBeNull();
  });

  it("level で見出しの階層を替える", () => {
    render(<AgentForm tools={tools} level={3} onSubmit={() => {}} />);
    expect(screen.getByRole("heading", { level: 3, name: "基本の情報" })).toBeTruthy();
  });

  it("送信中は、ボタンを aria-disabled と aria-busy にし、重ねて送らない", async () => {
    let resolve: () => void = () => {};
    const onSubmit = vi.fn(() => new Promise<void>(r => (resolve = r)));
    render(<AgentForm tools={tools} onSubmit={onSubmit} pendingLabel="保存中" submitLabel="変更を保存する" />);
    fill(/名前/, "議事録の係");
    fill(/指示/, "まとめる");
    fireEvent.click(screen.getByRole("button", { name: "変更を保存する" }));
    const button = screen.getByRole("button", { name: /保存中/ });
    expect(button.getAttribute("aria-disabled")).toBe("true");
    expect(button.getAttribute("aria-busy")).toBe("true");
    fireEvent.submit(button.closest("form")!);
    expect(onSubmit).toHaveBeenCalledTimes(1);
    await act(async () => resolve());
    expect(screen.getByRole("button", { name: "変更を保存する" }).hasAttribute("aria-disabled")).toBe(false);
  });

  it("エラーが1つだけなら、まとめを出さずに、その項目へフォーカスを移す", () => {
    render(<AgentForm tools={tools} onSubmit={() => {}} />);
    fill(/名前/, "議事録の係");
    fireEvent.click(screen.getByRole("button", { name: "エージェントを作る" }));
    expect(screen.queryByText(/件の入力を直してください。/)).toBeNull();
    const instructions = screen.getByRole("textbox", { name: /指示/ });
    expect(instructions.getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(instructions);
  });

  it("名前と指示は「（必須）」を名前に含め、道具は必須にしない", () => {
    render(<AgentForm tools={tools} onSubmit={() => {}} />);
    expect(screen.getByRole("textbox", { name: /名前（必須）/ })).toBeTruthy();
    expect(screen.getByRole("textbox", { name: /指示（必須）/ })).toBeTruthy();
    expect(screen.getByRole("group", { name: "使わせる道具" }).textContent).not.toContain("（必須）");
  });

  it("サーバーが道具のエラーを返すと、グループから指し、最初の道具へフォーカスを移し、選び直すと消す", async () => {
    const onSubmit = vi.fn().mockResolvedValue({ tools: "ウェブ検索は、この組織では使えません。外してください。" });
    render(<AgentForm tools={tools} defaultValues={{ name: "議事録の係", instructions: "まとめる", tools: ["web-search"] }} onSubmit={onSubmit} />);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "エージェントを作る" })));
    const group = screen.getByRole("group", { name: "使わせる道具" });
    const describedBy = group.getAttribute("aria-describedby");
    expect(document.getElementById(describedBy!)?.textContent).toContain("ウェブ検索は、この組織では使えません。");
    const checkboxes = screen.getAllByRole("checkbox");
    for (const box of checkboxes) expect(box.getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(checkboxes[0]);
    fireEvent.click(screen.getByRole("checkbox", { name: "ウェブ検索" }));
    expect(group.hasAttribute("aria-describedby")).toBe(false);
    for (const box of screen.getAllByRole("checkbox")) expect(box.hasAttribute("aria-invalid")).toBe(false);
  });

  it("通信の失敗のバナーは alert で伝え、送り直すと消す", async () => {
    const onSubmit = vi.fn().mockRejectedValueOnce(new Error("x")).mockResolvedValueOnce(undefined);
    render(<AgentForm tools={tools} defaultValues={{ name: "議事録の係", instructions: "まとめる" }} onSubmit={onSubmit} />);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "エージェントを作る" })));
    expect(screen.getByRole("alert").textContent).toContain("エージェントを作れませんでした。");
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "エージェントを作る" })));
    expect(screen.queryByText(/エージェントを作れませんでした。/)).toBeNull();
  });
});
