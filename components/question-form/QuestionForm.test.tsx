import { act, fireEvent, render, screen } from "@testing-library/react";
import { QuestionForm, type QuestionFormProps, type QuestionSection } from "./index.js";

const sections: QuestionSection[] = [
  {
    title: "使い方",
    questions: [
      {
        id: "frequency",
        type: "single",
        label: "どのくらいの頻度で使いますか",
        required: true,
        options: [
          { value: "daily", label: "毎日" },
          { value: "weekly", label: "週に数回" },
        ],
      },
      {
        id: "features",
        type: "multiple",
        label: "よく使う機能を選択してください",
        required: true,
        options: [
          { value: "share", label: "共有" },
          { value: "search", label: "検索" },
        ],
      },
    ],
  },
  {
    title: "ご意見",
    questions: [
      { id: "comment", type: "text", label: "改善してほしいことを書いてください", required: true },
      { id: "other", type: "text", label: "そのほかのご意見" },
    ],
  },
];

function setup(props: Partial<QuestionFormProps> = {}) {
  const onSubmit = props.onSubmit ?? vi.fn();
  render(<QuestionForm sections={sections} submitLabel="回答を送信する" {...props} onSubmit={onSubmit} />);
  return { onSubmit };
}

// 送信中はボタンの名前が「送信中」に替わるため、type="submit" のボタンで取る
const submitButton = () => document.querySelector<HTMLButtonElement>('button[type="submit"]')!;
const send = () => fireEvent.submit(submitButton().closest("form")!);

function answerAll() {
  fireEvent.click(screen.getByRole("radio", { name: "毎日" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "検索" }));
  fireEvent.change(screen.getByRole("textbox", { name: /改善してほしいこと/ }), { target: { value: "検索を速くしてほしい" } });
}

describe("QuestionForm", () => {
  it("まとまりごとに見出しを描き、質問の種類ごとに入力欄を描く", () => {
    setup();
    expect(screen.getByRole("heading", { level: 2, name: "使い方" })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 2, name: "ご意見" })).toBeTruthy();
    expect(screen.getByRole("group", { name: /どのくらいの頻度で使いますか/ }).tagName).toBe("FIELDSET");
    expect(screen.getByRole("group", { name: /よく使う機能を選択してください/ }).tagName).toBe("FIELDSET");
    expect(screen.getAllByRole("radio")).toHaveLength(2);
    expect(screen.getAllByRole("checkbox")).toHaveLength(2);
    expect(screen.getAllByRole("textbox")).toHaveLength(2);
  });

  it("level で見出しの階層を選ぶ", () => {
    setup({ level: 3 });
    expect(screen.getByRole("heading", { level: 3, name: "使い方" })).toBeTruthy();
  });

  it("必須の質問には「（必須）」を付け、任意の質問には付けない", () => {
    setup();
    expect(screen.getByRole("group", { name: /どのくらいの頻度で使いますか/ }).textContent).toContain("（必須）");
    expect(screen.getByText("そのほかのご意見").textContent).not.toContain("（必須）");
    expect(screen.queryByText("すべての項目が必須です。")).toBeNull();
  });

  it("すべての質問が必須なら、先頭に1回だけ書き、項目ごとには付けない", () => {
    const allRequired = sections.map(section => ({ ...section, questions: section.questions.map(q => ({ ...q, required: true })) }));
    setup({ sections: allRequired });
    expect(screen.getByText("すべての項目が必須です。")).toBeTruthy();
    expect(screen.queryByText("（必須）")).toBeNull();
    // 見た目の「（必須）」がなくても、入力欄には必須を付ける
    expect((screen.getByRole("radio", { name: "毎日" }) as HTMLInputElement).required).toBe(true);
    expect(screen.getByRole("textbox", { name: "そのほかのご意見" }).getAttribute("aria-required")).toBe("true");
  });

  it("送信したときに、未回答の必須の質問にエラーを出し、最初の質問へフォーカスを移して、まとめを出す", () => {
    const { onSubmit } = setup();
    send();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(screen.getByRole("radio", { name: "毎日" }));
    expect(screen.getByText("選択肢を1つ選択してください。")).toBeTruthy();
    expect(screen.getByText("選択肢を1つ以上選択してください。")).toBeTruthy();
    expect(screen.getByText("回答を入力してください。")).toBeTruthy();
    const alerts = screen.getAllByRole("alert");
    expect(alerts).toHaveLength(1);
    expect(alerts[0].textContent).toContain("3件の回答を直してください。");
    expect(screen.getByRole("link", { name: "改善してほしいことを書いてください：回答を入力してください。" })).toBeTruthy();
  });

  it("エラーをグループと入力欄から指し、aria-invalid を付ける", () => {
    setup();
    send();
    const group = screen.getByRole("group", { name: /よく使う機能を選択してください/ });
    const errorId = group.getAttribute("aria-describedby")!;
    expect(document.getElementById(errorId)?.textContent).toBe("選択肢を1つ以上選択してください。");
    expect(screen.getByRole("checkbox", { name: "共有" }).getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByRole("textbox", { name: /改善してほしいこと/ }).getAttribute("aria-invalid")).toBe("true");
  });

  it("まとめのリンクを押すと、その質問へフォーカスを移す", () => {
    setup();
    send();
    fireEvent.click(screen.getByRole("link", { name: /よく使う機能を選択してください/ }));
    expect(document.activeElement).toBe(screen.getByRole("checkbox", { name: "共有" }));
  });

  it("直した質問のエラーをすぐに消し、まとめの件数を合わせ、すべて直ったらまとめを消す", () => {
    setup();
    send();
    fireEvent.click(screen.getByRole("radio", { name: "毎日" }));
    expect(screen.queryByText("選択肢を1つ選択してください。")).toBeNull();
    expect(screen.getByRole("alert").textContent).toContain("2件の回答を直してください。");
    fireEvent.click(screen.getByRole("checkbox", { name: "共有" }));
    expect(screen.getByRole("alert").textContent).toContain("1件の回答を直してください。");
    fireEvent.change(screen.getByRole("textbox", { name: /改善してほしいこと/ }), { target: { value: "とくになし" } });
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("エラーが1つだけなら、まとめを出さずにその質問へフォーカスを移す", () => {
    setup();
    fireEvent.click(screen.getByRole("radio", { name: "毎日" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "共有" }));
    send();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: /改善してほしいこと/ }));
  });

  it("入力中はエラーの出ていない質問を確かめず、離れたときに確かめる", () => {
    setup();
    const textbox = screen.getByRole("textbox", { name: /改善してほしいこと/ });
    fireEvent.focus(textbox);
    fireEvent.change(textbox, { target: { value: " " } });
    expect(screen.queryByText("回答を入力してください。")).toBeNull();
    fireEvent.blur(textbox, { relatedTarget: document.body });
    expect(screen.getByText("回答を入力してください。")).toBeTruthy();
  });

  it("グループの中の選択肢どうしの移動では確かめない", () => {
    setup();
    const share = screen.getByRole("checkbox", { name: "共有" });
    const search = screen.getByRole("checkbox", { name: "検索" });
    fireEvent.blur(share, { relatedTarget: search });
    expect(screen.queryByText("選択肢を1つ以上選択してください。")).toBeNull();
  });

  it("答えを、質問の id ごとに渡す", async () => {
    const { onSubmit } = setup();
    answerAll();
    await act(async () => send());
    expect(onSubmit).toHaveBeenCalledWith({ frequency: "daily", features: ["search"], comment: "検索を速くしてほしい", other: "" });
  });

  it("複数選ぶ質問の答えは、選んだ順ではなく選択肢の順に並べる", async () => {
    const onSubmit = vi.fn();
    setup({ onSubmit });
    answerAll();
    fireEvent.click(screen.getByRole("checkbox", { name: "共有" }));
    await act(async () => send());
    expect(onSubmit.mock.calls[0][0].features).toEqual(["share", "search"]);
  });

  it("送信中は、ボタンを送信中にし、2回目の送信を受け付けない", async () => {
    let resolve!: () => void;
    const onSubmit = vi.fn(() => new Promise<void>(r => (resolve = r)));
    setup({ onSubmit, pendingLabel: "送信中" });
    answerAll();
    await act(async () => send());
    expect(submitButton().getAttribute("aria-busy")).toBe("true");
    expect(screen.getByRole("button", { name: "送信中" })).toBe(submitButton());
    await act(async () => send());
    expect(onSubmit).toHaveBeenCalledTimes(1);
    await act(async () => resolve());
    expect(submitButton().getAttribute("aria-busy")).toBeNull();
  });

  it("サーバーが返したエラーを、送信したときのエラーと同じに出す", async () => {
    setup({ onSubmit: async () => ({ comment: "1000文字以内で入力してください。", frequency: "選択肢から選び直してください。" }) });
    answerAll();
    await act(async () => send());
    expect(screen.getByText("1000文字以内で入力してください。")).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toContain("2件の回答を直してください。");
    expect(document.activeElement).toBe(screen.getByRole("radio", { name: "毎日" }));
  });

  it("サーバーが返したエラーは、答えを変えずに質問から離れても残し、答えを変えたら消す", async () => {
    setup({ onSubmit: async () => ({ comment: "1000文字以内で入力してください。", frequency: "選択肢から選び直してください。" }) });
    answerAll();
    await act(async () => send());
    const comment = screen.getByRole("textbox", { name: /改善してほしいこと/ });
    // まとめのリンクから、もう1つのエラーの質問へ移る。元の質問からは、答えを変えずに離れる
    act(() => comment.focus());
    act(() => submitButton().focus());
    expect(screen.getByRole("alert").textContent).toContain("2件の回答を直してください。");
    expect(comment.getAttribute("aria-invalid")).toBe("true");
    fireEvent.change(comment, { target: { value: "検索を速く" } });
    expect(comment.getAttribute("aria-invalid")).toBeNull();
    expect(screen.getByRole("alert").textContent).toContain("1件の回答を直してください。");
  });

  it("送信に失敗したら、入力を残したまま、もう一度送信できることを書いたバナーを出す", async () => {
    setup({ onSubmit: async () => Promise.reject(new Error("network")) });
    answerAll();
    await act(async () => send());
    expect(screen.getByRole("alert").textContent).toBe("回答を送信できませんでした。時間をおいてもう一度送信してください。");
    expect((screen.getByRole("textbox", { name: /改善してほしいこと/ }) as HTMLTextAreaElement).value).toBe("検索を速くしてほしい");
  });

  it("1つ選ぶ質問の選択肢が6個以上なら、1回だけ知らせる", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const options = ["a", "b", "c", "d", "e", "f"].map(v => ({ value: v, label: v }));
    setup({ sections: [{ title: "使い方", questions: [{ id: "many", type: "single", label: "どれを使いますか", options }] }] });
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  it("ブラウザの入力の検査を使わない", () => {
    setup();
    expect(screen.getByRole("button", { name: "回答を送信する" })).toBe(submitButton());
    expect((submitButton().closest("form") as HTMLFormElement).noValidate).toBe(true);
  });
});
