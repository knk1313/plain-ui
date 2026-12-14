import { act, fireEvent, render, screen } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { formatRelativeTime } from "../../lib/date.js";
import { Button } from "../button/Button.js";
import { Notification } from "./Notification.js";

const now = new Date(2026, 11, 1, 15, 0);
const minutesAgo = (minutes: number) => new Date(now.getTime() - minutes * 60 * 1000);

describe("Notification", () => {
  it("題、本文、時刻を出す", () => {
    render(
      <Notification title="書き出しが終わりました。" time={minutesAgo(3)} now={now}>
        12件のドキュメントを書き出しました。
      </Notification>,
    );
    expect(screen.getByText("書き出しが終わりました。")).toBeTruthy();
    expect(screen.getByText("12件のドキュメントを書き出しました。")).toBeTruthy();
    expect(screen.getByText("3分前")).toBeTruthy();
  });

  it("時刻を time 要素で出し、dateTime に正確な時刻を入れる", () => {
    const time = minutesAgo(3);
    render(<Notification title="書き出しが終わりました。" time={time} now={now} />);
    const element = screen.getByText("3分前");
    expect(element.tagName).toBe("TIME");
    expect(element.getAttribute("datetime")).toBe(time.toISOString());
  });

  it("24時間以内は今からの時間で、それより前は日付と時刻で書く", () => {
    expect(formatRelativeTime(new Date(now.getTime() - 30 * 1000), now)).toBe("たった今");
    expect(formatRelativeTime(minutesAgo(1), now)).toBe("1分前");
    expect(formatRelativeTime(minutesAgo(59), now)).toBe("59分前");
    expect(formatRelativeTime(minutesAgo(60), now)).toBe("1時間前");
    expect(formatRelativeTime(minutesAgo(24 * 60 - 1), now)).toBe("23時間前");
    expect(formatRelativeTime(new Date(2026, 10, 24, 9, 5), now)).toBe("2026年11月24日 9:05");
    // 端末の時計のずれで now より後になっても、「-1分前」にしない
    expect(formatRelativeTime(minutesAgo(-5), now)).toBe("たった今");
  });

  it("サーバーでは時刻の文字を空にし、ハイドレーションで食い違わずに、ブラウザの時刻で書き直す", async () => {
    // サーバーとブラウザで今の時刻（と時差）が違う場合に見立てる。サーバーで書いた文字を、ハイドレーションで残さない
    vi.useFakeTimers({ toFake: ["Date"] });
    const time = minutesAgo(3);
    const element = <Notification title="書き出しが終わりました。" time={time} />;
    vi.setSystemTime(minutesAgo(1));
    const container = document.createElement("div");
    container.innerHTML = renderToString(element);
    document.body.appendChild(container);
    const timeElement = container.querySelector("time");
    expect(timeElement?.textContent).toBe("");
    expect(timeElement?.getAttribute("datetime")).toBe(time.toISOString());

    vi.setSystemTime(now);
    const onRecoverableError = vi.fn();
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    let root: ReturnType<typeof hydrateRoot> | undefined;
    await act(async () => {
      root = hydrateRoot(container, element, { onRecoverableError });
    });
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
    expect(container.querySelector("time")?.textContent).toBe("3分前");
    act(() => root?.unmount());
    container.remove();
    error.mockRestore();
    vi.useRealTimers();
  });

  it("未読は、印の点と太い題に加え、読み上げで題の前に「未読」と読む", () => {
    const { container } = render(<Notification unread href="#/documents/42" title="コメントが付きました。" time={minutesAgo(3)} now={now} />);
    const link = screen.getByRole("link", { name: "未読：コメントが付きました。" });
    expect(link.parentElement?.className.split(" ")).toContain("font-semibold");
    expect(container.querySelector("[data-unread-dot]")).not.toBeNull();
  });

  it("既読は、印と「未読」の読み上げを出さず、題を標準の太さにする", () => {
    const { container } = render(<Notification href="#/documents/42" title="コメントが付きました。" time={minutesAgo(3)} now={now} />);
    const link = screen.getByRole("link", { name: "コメントが付きました。" });
    expect(link.parentElement?.className.split(" ")).toContain("font-normal");
    expect(container.querySelector("[data-unread-dot]")).toBeNull();
  });

  it("href を渡さないときは、リンクを置かない", () => {
    render(<Notification title="書き出しが終わりました。" time={minutesAgo(3)} now={now} />);
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("href を渡すと、題をリンクにし、その ::after を通知の全体に広げる", () => {
    render(<Notification href="#/documents/42" title="コメントが付きました。" time={minutesAgo(3)} now={now} />);
    const link = screen.getByRole("link");
    expect(link.getAttribute("href")).toBe("#/documents/42");
    const classes = link.className.split(" ");
    expect(classes).toContain("after:absolute");
    expect(classes).toContain("after:inset-0");
    expect(classes).toContain("focus-visible:after:ring-2");
  });

  it("リンクを押すと onOpen を呼ぶ", () => {
    const onOpen = vi.fn();
    render(<Notification href="#/documents/42" onOpen={onOpen} title="コメントが付きました。" time={minutesAgo(3)} now={now} />);
    fireEvent.click(screen.getByRole("link"));
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it("操作のボタンをリンクの中に入れず、押してもリンクの onOpen を呼ばない", () => {
    const onOpen = vi.fn();
    const onApprove = vi.fn();
    render(
      <Notification
        href="#/documents/40"
        onOpen={onOpen}
        title="編集を求めています。"
        time={minutesAgo(3)}
        now={now}
        actions={<Button size="sm" onClick={onApprove}>承認する</Button>}
      />,
    );
    const link = screen.getByRole("link");
    const button = screen.getByRole("button", { name: "承認する" });
    expect(link.contains(button)).toBe(false);
    expect(button.closest("a")).toBeNull();
    fireEvent.click(button);
    expect(onApprove).toHaveBeenCalledTimes(1);
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("操作のまとまりを relative にし、リンクの ::after より手前に描く（z-index は付けない）", () => {
    render(
      <Notification href="#/documents/40" title="編集を求めています。" time={minutesAgo(3)} now={now} actions={<Button size="sm">承認する</Button>} />,
    );
    const group = screen.getByRole("button", { name: "承認する" }).parentElement!;
    const classes = group.className.split(" ");
    expect(classes).toContain("relative");
    expect(classes.some(name => name.startsWith("z-"))).toBe(false);
  });

  it("キーボードでは、リンク、操作のボタンの順にフォーカスが移る（どちらもネイティブの要素）", () => {
    render(
      <Notification href="#/documents/40" title="編集を求めています。" time={minutesAgo(3)} now={now} actions={<Button size="sm">承認する</Button>} />,
    );
    const link = screen.getByRole("link");
    const button = screen.getByRole("button", { name: "承認する" });
    expect(link.tagName).toBe("A");
    expect(button.tagName).toBe("BUTTON");
    expect(link.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("div の標準の属性を受け取る", () => {
    render(<Notification data-testid="notification" id="n-1" title="コメントが付きました。" time={minutesAgo(3)} now={now} />);
    expect(screen.getByTestId("notification").id).toBe("n-1");
  });
});
