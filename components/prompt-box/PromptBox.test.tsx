import { fireEvent, render, screen } from "@testing-library/react";
import { createRef, useState } from "react";
import { PromptBox, type PromptBoxProps } from "./PromptBox.js";

// 指示を状態で持ち、送ったら空にする使い方
function Session(props: Partial<PromptBoxProps> & { onSend?: (value: string) => void; initial?: string }) {
  const { onSend, initial = "", ...rest } = props;
  const [value, setValue] = useState(initial);
  return (
    <PromptBox
      aria-label="指示"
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

const textbox = () => screen.getByRole("textbox", { name: "指示" });

describe("PromptBox", () => {
  it("Enter で送り、入力欄に改行を入れない", () => {
    const onSend = vi.fn();
    render(<Session onSend={onSend} initial="テストを直して" />);
    const enter = fireEvent.keyDown(textbox(), { key: "Enter" });
    expect(onSend).toHaveBeenCalledWith("テストを直して");
    expect(enter).toBe(false);
    expect(textbox()).toHaveProperty("value", "");
  });

  it("Shift+Enter では送らず、改行のままにする", () => {
    const onSend = vi.fn();
    render(<Session onSend={onSend} initial="1行目" />);
    expect(fireEvent.keyDown(textbox(), { key: "Enter", shiftKey: true })).toBe(true);
    expect(onSend).not.toHaveBeenCalled();
  });

  it("かな漢字の変換中の Enter では送らない", () => {
    const onSend = vi.fn();
    render(<Session onSend={onSend} initial="てすと" />);
    fireEvent.keyDown(textbox(), { key: "Enter", isComposing: true });
    fireEvent.keyDown(textbox(), { key: "Enter", keyCode: 229 });
    expect(onSend).not.toHaveBeenCalled();
  });

  it("送信のボタンで送る", () => {
    const onSend = vi.fn();
    render(<Session onSend={onSend} initial="こんにちは" />);
    fireEvent.click(screen.getByRole("button", { name: "送信" }));
    expect(onSend).toHaveBeenCalledWith("こんにちは");
  });

  it("空白だけのときは送らず、ボタンを押すと入力欄へフォーカスを移す", () => {
    const onSend = vi.fn();
    render(<Session onSend={onSend} initial={"  \n "} />);
    fireEvent.click(screen.getByRole("button", { name: "送信" }));
    expect(onSend).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(textbox());
  });

  it("続けて2回押しても、1回だけ送る", () => {
    const onSubmit = vi.fn();
    render(<PromptBox aria-label="指示" value="直して" onChange={() => {}} onSubmit={onSubmit} />);
    fireEvent.keyDown(textbox(), { key: "Enter" });
    fireEvent.keyDown(textbox(), { key: "Enter" });
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("false を返したときは、続けて送れる", () => {
    const onSubmit = vi.fn(() => false as const);
    render(<PromptBox aria-label="指示" value="直して" onChange={() => {}} onSubmit={onSubmit} />);
    fireEvent.keyDown(textbox(), { key: "Enter" });
    fireEvent.keyDown(textbox(), { key: "Enter" });
    expect(onSubmit).toHaveBeenCalledTimes(2);
  });

  it("実行中は、送信のボタンが停止に替わり、押すと onStop を呼ぶ。Enter では送らない", () => {
    const onSend = vi.fn();
    const onStop = vi.fn();
    render(<Session onSend={onSend} initial="続きを書いて" generating onStop={onStop} />);
    expect(screen.queryByRole("button", { name: "送信" })).toBeNull();
    fireEvent.keyDown(textbox(), { key: "Enter" });
    expect(onSend).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "停止" }));
    expect(onStop).toHaveBeenCalledTimes(1);
  });

  it("送信と停止は同じボタンの要素のまま替わる", () => {
    const { rerender } = render(<PromptBox aria-label="指示" value="" onChange={() => {}} onSubmit={() => {}} onStop={() => {}} />);
    const button = screen.getByRole("button", { name: "送信" });
    rerender(<PromptBox aria-label="指示" value="" onChange={() => {}} onSubmit={() => {}} onStop={() => {}} generating />);
    expect(screen.getByRole("button", { name: "停止" })).toBe(button);
  });

  it("disabled のときは送らず、送信のボタンも押せない", () => {
    const onSend = vi.fn();
    render(<Session onSend={onSend} initial="直して" disabled />);
    expect(textbox()).toHaveProperty("disabled", true);
    expect(screen.getByRole("button", { name: "送信" }).getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "送信" }));
    expect(onSend).not.toHaveBeenCalled();
  });

  it("above、actions、notice を、入力欄の上、足元の左、枠の上に置く", () => {
    render(
      <Session
        above={<p>添付</p>}
        actions={<button type="button">補助</button>}
        notice={<p>知らせ</p>}
      />,
    );
    const order = [screen.getByText("知らせ"), screen.getByText("添付"), textbox(), screen.getByRole("button", { name: "補助" }), screen.getByRole("button", { name: "送信" })];
    for (let i = 1; i < order.length; i++) {
      expect(order[i - 1]!.compareDocumentPosition(order[i]!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
  });

  it("branch と folder を、読み上げの名前つきで出す。省いたときは行を出さない", () => {
    const { container, rerender } = render(<PromptBox aria-label="指示" value="" onChange={() => {}} onSubmit={() => {}} />);
    expect(container.querySelector("p")).toBeNull();
    rerender(<PromptBox aria-label="指示" value="" onChange={() => {}} onSubmit={() => {}} branch="main" folder="plain-ui" />);
    expect(container.querySelector("p")!.textContent).toBe("ブランチ：mainフォルダ：plain-ui");
  });

  it("未入力は1行で、入力に合わせて4行まで伸び、超えたら中をスクロールする", () => {
    const rows = (value: string) => {
      const { unmount } = render(<PromptBox aria-label="指示" value={value} onChange={() => {}} onSubmit={() => {}} />);
      const result = textbox().getAttribute("rows");
      unmount();
      return result;
    };
    expect(rows("")).toBe("1");
    expect(rows("1\n2")).toBe("2");
    expect(rows("1\n2\n3\n4")).toBe("4");
    expect(rows("1\n2\n3\n4\n5")).toBe("4");
    expect(rows(Array(20).fill("a").join("\n"))).toBe("4");
    render(<PromptBox aria-label="指示" value="" onChange={() => {}} onSubmit={() => {}} />);
    expect(textbox().className).toContain("max-h-[calc(4lh+1rem)]");
    expect(textbox().className).toContain("overflow-y-auto");
  });

  it("ref で入力欄を受け取る", () => {
    const ref = createRef<HTMLTextAreaElement>();
    render(<PromptBox ref={ref} aria-label="指示" value="" onChange={() => {}} onSubmit={() => {}} />);
    expect(ref.current).toBe(textbox());
  });

  it("名前がないときは、1回だけ console.warn で知らせる", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<PromptBox value="" onChange={() => {}} onSubmit={() => {}} />);
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });
});

describe("PromptBox: sendDisabledWhenEmpty", () => {
  const send = () => screen.getByRole("button", { name: "送信" });

  it("指定しないときは、空でも送信のボタンを押せるままにする", () => {
    render(<Session initial="" />);
    expect(send().getAttribute("aria-disabled")).not.toBe("true");
  });

  it("指定すると、空と空白だけのあいだ、送信のボタンを押せなくする", () => {
    const onSend = vi.fn();
    render(<Session sendDisabledWhenEmpty onSend={onSend} initial={"  \n "} />);
    expect(send().getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(send());
    expect(onSend).not.toHaveBeenCalled();
  });

  it("指定すると、入力した途端に押せて、送って空に戻るとまた押せなくなる", () => {
    const onSend = vi.fn();
    render(<Session sendDisabledWhenEmpty onSend={onSend} />);
    expect(send().getAttribute("aria-disabled")).toBe("true");
    fireEvent.change(textbox(), { target: { value: "直して" } });
    expect(send().getAttribute("aria-disabled")).not.toBe("true");
    fireEvent.click(send());
    expect(onSend).toHaveBeenCalledWith("直して");
    expect(send().getAttribute("aria-disabled")).toBe("true");
  });

  it("指定しても、生成中の「停止」は、入力が空でも押せる", () => {
    const onStop = vi.fn();
    render(<PromptBox aria-label="指示" value="" onChange={() => {}} onSubmit={() => {}} generating onStop={onStop} sendDisabledWhenEmpty />);
    const stop = screen.getByRole("button", { name: "停止" });
    expect(stop.getAttribute("aria-disabled")).not.toBe("true");
    fireEvent.click(stop);
    expect(onStop).toHaveBeenCalled();
  });
});
