import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef, useState } from "react";
import { Composer, type ComposerProps } from "./Composer.js";

// 文章を状態で持ち、送ったら空にする使い方
function Chat(props: Partial<ComposerProps> & { onSend?: (value: string) => void; initial?: string }) {
  const { onSend, initial = "", ...rest } = props;
  const [value, setValue] = useState(initial);
  return (
    <Composer
      aria-label="メッセージ"
      value={value}
      onChange={setValue}
      onSubmit={next => {
        onSend?.(next);
        setValue("");
      }}
      {...rest}
    />
  );
}

const textbox = () => screen.getByRole("textbox", { name: "メッセージ" });

describe("Composer", () => {
  it("Enter で送り、入力欄に改行を入れない", () => {
    const onSend = vi.fn();
    render(<Chat onSend={onSend} initial="議事録を要約して" />);
    const enter = fireEvent.keyDown(textbox(), { key: "Enter" });
    expect(onSend).toHaveBeenCalledWith("議事録を要約して");
    // preventDefault したときは false が返る
    expect(enter).toBe(false);
    expect(textbox()).toHaveProperty("value", "");
  });

  it("Shift+Enter では送らず、改行のままにする", () => {
    const onSend = vi.fn();
    render(<Chat onSend={onSend} initial="1行目" />);
    const enter = fireEvent.keyDown(textbox(), { key: "Enter", shiftKey: true });
    expect(onSend).not.toHaveBeenCalled();
    expect(enter).toBe(true);
  });

  it("かな漢字の変換中の Enter（isComposing と keyCode 229）では送らない", () => {
    const onSend = vi.fn();
    render(<Chat onSend={onSend} initial="ぎじろく" />);
    fireEvent.keyDown(textbox(), { key: "Enter", isComposing: true });
    fireEvent.keyDown(textbox(), { key: "Enter", keyCode: 229 });
    expect(onSend).not.toHaveBeenCalled();
  });

  it("送信のボタンで送る", () => {
    const onSend = vi.fn();
    render(<Chat onSend={onSend} initial="こんにちは" />);
    fireEvent.click(screen.getByRole("button", { name: "送信する" }));
    expect(onSend).toHaveBeenCalledWith("こんにちは");
  });

  it("空白だけのときは送らず、ボタンを押すと入力欄へフォーカスを移す", () => {
    const onSend = vi.fn();
    render(<Chat onSend={onSend} initial={"  \n "} />);
    fireEvent.keyDown(textbox(), { key: "Enter" });
    const button = screen.getByRole("button", { name: "送信する" });
    button.focus();
    fireEvent.click(button);
    expect(onSend).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(textbox());
  });

  it("生成中は「生成を止める」のボタンに替え、押すと onStop を呼び、Enter でも送らない", () => {
    const onSend = vi.fn();
    const onStop = vi.fn();
    render(<Chat onSend={onSend} onStop={onStop} generating initial="次の質問" />);
    expect(screen.queryByRole("button", { name: "送信する" })).toBeNull();
    const stop = screen.getByRole("button", { name: "生成を止める" });
    expect(stop.getAttribute("type")).toBe("button");
    fireEvent.click(stop);
    expect(onStop).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(textbox(), { key: "Enter" });
    expect(onSend).not.toHaveBeenCalled();
    // 生成中も、次の文章は書ける
    expect(textbox()).toHaveProperty("disabled", false);
  });

  it("送信と生成を止めるは同じボタンで、替わってもフォーカスを外さない", () => {
    const { rerender } = render(<Composer aria-label="メッセージ" value="質問" onChange={() => {}} onSubmit={() => {}} />);
    const button = screen.getByRole("button", { name: "送信する" });
    button.focus();
    rerender(<Composer aria-label="メッセージ" value="" onChange={() => {}} onSubmit={() => {}} generating onStop={() => {}} />);
    expect(screen.getByRole("button", { name: "生成を止める" })).toBe(button);
    expect(document.activeElement).toBe(button);
  });

  it("押せないときは、入力も送信もできない", () => {
    const onSubmit = vi.fn();
    render(<Composer aria-label="メッセージ" value="質問" onChange={() => {}} onSubmit={onSubmit} disabled />);
    expect(textbox()).toHaveProperty("disabled", true);
    const button = screen.getByRole("button", { name: "送信する" });
    expect(button.getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(button);
    fireEvent.keyDown(textbox(), { key: "Enter" });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("行の数に合わせて rows を増やし、3行から8行の間に収める", () => {
    const { rerender } = render(<Composer aria-label="メッセージ" value="" onChange={() => {}} onSubmit={() => {}} />);
    expect(textbox().getAttribute("rows")).toBe("3");
    rerender(<Composer aria-label="メッセージ" value={"1\n2\n3\n4\n5"} onChange={() => {}} onSubmit={() => {}} />);
    expect(textbox().getAttribute("rows")).toBe("5");
    rerender(<Composer aria-label="メッセージ" value={Array.from({ length: 20 }, (_, i) => i).join("\n")} onChange={() => {}} onSubmit={() => {}} />);
    expect(textbox().getAttribute("rows")).toBe("8");
  });

  it("above を入力欄の上に、beside を入力欄と送信のボタンの間に置く", () => {
    render(
      <Composer
        aria-label="メッセージ"
        value=""
        onChange={() => {}}
        onSubmit={() => {}}
        above={<p>添付したファイル</p>}
        beside={<button type="button">ファイルを添付する</button>}
      />,
    );
    const above = screen.getByText("添付したファイル");
    const attach = screen.getByRole("button", { name: "ファイルを添付する" });
    const send = screen.getByRole("button", { name: "送信する" });
    const follows = (a: Node, b: Node) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    expect(follows(above, textbox())).toBe(true);
    expect(follows(textbox(), attach)).toBe(true);
    expect(follows(attach, send)).toBe(true);
  });

  it("渡した onKeyDown で preventDefault したときは送らない", () => {
    const onSubmit = vi.fn();
    render(
      <Composer aria-label="メッセージ" value="質問" onChange={() => {}} onSubmit={onSubmit} onKeyDown={event => event.preventDefault()} />,
    );
    fireEvent.keyDown(textbox(), { key: "Enter" });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("名前がないときは、開発時に1回だけ知らせる", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = render(<Composer value="" onChange={() => {}} onSubmit={() => {}} />);
    rerender(<Composer value="a" onChange={() => {}} onSubmit={() => {}} />);
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  it("notice の内容を、入力欄の上に描く（下に置くと、出たときに入力欄とボタンが動く）", () => {
    render(<Chat notice={<p>アップロードが終わってから送信してください。</p>} />);
    const note = screen.getByText("アップロードが終わってから送信してください。");
    expect(textbox().compareDocumentPosition(note) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
  });

  it("続けて2回押しても、使う側が value か generating を変えるまでは1回だけ送る", () => {
    const onSubmit = vi.fn();
    // 送信を非同期で始め、まだ value も generating も変えない使い方
    const { rerender } = render(<Composer aria-label="メッセージ" value="質問" onChange={() => {}} onSubmit={onSubmit} />);
    const button = screen.getByRole("button", { name: "送信する" });
    fireEvent.click(button);
    fireEvent.click(button);
    fireEvent.keyDown(textbox(), { key: "Enter" });
    expect(onSubmit).toHaveBeenCalledTimes(1);
    // 生成を始めて終えた後は、また送れる
    rerender(<Composer aria-label="メッセージ" value="質問" onChange={() => {}} onSubmit={onSubmit} generating onStop={() => {}} />);
    rerender(<Composer aria-label="メッセージ" value="質問" onChange={() => {}} onSubmit={onSubmit} />);
    fireEvent.click(button);
    expect(onSubmit).toHaveBeenCalledTimes(2);
    // 文章を変えた後も、また送れる
    rerender(<Composer aria-label="メッセージ" value="次の質問" onChange={() => {}} onSubmit={onSubmit} />);
    fireEvent.click(button);
    expect(onSubmit).toHaveBeenCalledTimes(3);
  });

  it("onSubmit が false を返したときは、送らなかったとみなし、続けて送れる", () => {
    const onSubmit = vi.fn(() => false);
    render(<Composer aria-label="メッセージ" value="質問" onChange={() => {}} onSubmit={onSubmit} />);
    const button = screen.getByRole("button", { name: "送信する" });
    fireEvent.click(button);
    fireEvent.click(button);
    expect(onSubmit).toHaveBeenCalledTimes(2);
  });

  it("onSubmit の Promise が失敗しても、終わったら続けて送れる", async () => {
    // 使う側が失敗を知らせても、value も generating も変えないことがある
    const onSubmit = vi.fn(() => Promise.reject(new Error("通信に失敗した")).catch(() => {}));
    render(<Composer aria-label="メッセージ" value="質問" onChange={() => {}} onSubmit={onSubmit} />);
    const button = screen.getByRole("button", { name: "送信する" });
    fireEvent.click(button);
    fireEvent.click(button);
    expect(onSubmit).toHaveBeenCalledTimes(1);
    await act(async () => {});
    fireEvent.click(button);
    expect(onSubmit).toHaveBeenCalledTimes(2);
  });

  it("ref で入力欄（textarea）を受け取れる", () => {
    const ref = createRef<HTMLTextAreaElement>();
    render(<Composer ref={ref} aria-label="メッセージ" value="" onChange={() => {}} onSubmit={() => {}} />);
    expect(ref.current).toBe(textbox());
  });

  it("タッチの画面では、Enter で改行し、ボタンだけで送る", () => {
    // 指で操作する画面の条件（pointer: coarse）にだけ当てはまると答える
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query === "(pointer: coarse)",
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    const onSend = vi.fn();
    render(<Chat onSend={onSend} initial="1行目" />);
    expect(textbox().getAttribute("enterkeyhint")).toBe("enter");
    const enter = fireEvent.keyDown(textbox(), { key: "Enter" });
    // preventDefault しない（改行が入る）
    expect(enter).toBe(true);
    expect(onSend).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "送信する" }));
    expect(onSend).toHaveBeenCalledWith("1行目");
    vi.unstubAllGlobals();
  });

  it("マウスとキーボードの画面では、画面のキーボードの Enter を送信と示す", () => {
    render(<Chat />);
    expect(textbox().getAttribute("enterkeyhint")).toBe("send");
  });

  it("768px未満では、送信と止めるを、名前の付いたアイコンだけのボタンにする", () => {
    // 画面の幅の条件（matchMedia）の代わり。どの条件にも当てはまらない（狭い画面）と答える
    vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
    const { rerender } = render(<Chat />);
    const send = screen.getByRole("button", { name: "送信する" });
    expect(send.getAttribute("aria-label")).toBe("送信する");
    expect(send.textContent).toBe("");
    rerender(<Chat generating onStop={() => {}} />);
    // 同じ要素のまま、名前だけが替わる（押したボタンからフォーカスを外さない）
    expect(screen.getByRole("button", { name: "生成を止める" })).toBe(send);
    vi.unstubAllGlobals();
  });
});
