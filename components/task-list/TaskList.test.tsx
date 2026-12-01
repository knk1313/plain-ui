import { fireEvent, render, screen } from "@testing-library/react";
import { TaskItem, TaskList } from "./TaskList.js";

describe("TaskList", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 1, 10, 0));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("項目を ul の listitem として並べる", () => {
    render(
      <TaskList aria-label="タスク">
        <TaskItem title="議事録を共有する" completed={false} onCompletedChange={() => {}} />
        <TaskItem title="資料を印刷する" completed onCompletedChange={() => {}} />
      </TaskList>,
    );
    expect(screen.getByRole("list", { name: "タスク" })).toBeTruthy();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  it("チェックボックスに名前を付け、押すと次の値で onCompletedChange を呼ぶ", () => {
    const onCompletedChange = vi.fn();
    const { rerender } = render(<TaskItem title="議事録を共有する" completed={false} onCompletedChange={onCompletedChange} />);
    const checkbox = screen.getByRole("checkbox", { name: "議事録を共有するを完了にする" });
    fireEvent.click(checkbox);
    expect(onCompletedChange).toHaveBeenLastCalledWith(true);
    rerender(<TaskItem title="議事録を共有する" completed onCompletedChange={onCompletedChange} />);
    fireEvent.click(checkbox);
    expect(onCompletedChange).toHaveBeenLastCalledWith(false);
  });

  it("完了を、チェックに加えて文字で書き、取り消し線を引かない", () => {
    const { container } = render(<TaskItem title="議事録を共有する" completed onCompletedChange={() => {}} />);
    expect(screen.getByRole("checkbox")).toHaveProperty("checked", true);
    expect(screen.getByText("完了")).toBeTruthy();
    expect(container.querySelector(".line-through")).toBeNull();
  });

  it("期限を日付の書き方で書き、過ぎていて完了していなければ「期限切れ」と文字で書く", () => {
    const { rerender } = render(<TaskItem title="議事録を共有する" completed={false} onCompletedChange={() => {}} due={new Date(2026, 11, 5)} />);
    expect(screen.getByText("期限：2026年12月5日")).toBeTruthy();

    rerender(<TaskItem title="議事録を共有する" completed={false} onCompletedChange={() => {}} due={new Date(2026, 10, 28)} />);
    expect(screen.getByText("期限切れ：2026年11月28日")).toBeTruthy();

    // 期限の日の当日は、まだ期限切れにしない
    rerender(<TaskItem title="議事録を共有する" completed={false} onCompletedChange={() => {}} due={new Date(2026, 11, 1)} />);
    expect(screen.getByText("期限：2026年12月1日")).toBeTruthy();

    // 完了したタスクは、期限が過ぎていても期限切れにしない
    rerender(<TaskItem title="議事録を共有する" completed onCompletedChange={() => {}} due={new Date(2026, 10, 28)} />);
    expect(screen.queryByText(/期限切れ/)).toBeNull();
    expect(screen.getByText("期限：2026年11月28日")).toBeTruthy();
  });

  it("担当は、読み上げから外したアバターと、名前の文字で示す", () => {
    const { container } = render(<TaskItem title="議事録を共有する" completed={false} onCompletedChange={() => {}} assignee={{ name: "近藤 優太" }} />);
    expect(screen.getByText("担当：")).toBeTruthy();
    expect(screen.getByText("近藤 優太")).toBeTruthy();
    expect(container.querySelector("[aria-hidden='true'].rounded-full")).not.toBeNull();
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("onOpen を渡すと名前をボタンにし、チェックボックスを中に入れない", () => {
    const onOpen = vi.fn();
    const onCompletedChange = vi.fn();
    render(<TaskItem title="議事録を共有する" completed={false} onCompletedChange={onCompletedChange} onOpen={onOpen} />);
    const button = screen.getByRole("button", { name: "議事録を共有する" });
    expect(button.getAttribute("type")).toBe("button");
    expect(button.querySelector("input")).toBeNull();
    fireEvent.click(button);
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onCompletedChange).not.toHaveBeenCalled();
    // チェックボックスを押しても、詳細は開かない
    fireEvent.click(screen.getByRole("checkbox"));
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it("href を渡すと名前をリンクにする", () => {
    render(<TaskItem title="議事録を共有する" completed={false} onCompletedChange={() => {}} href="/tasks/1" />);
    const link = screen.getByRole("link", { name: "議事録を共有する" });
    expect(link.getAttribute("href")).toBe("/tasks/1");
    expect(link.querySelector("input")).toBeNull();
  });

  it("onOpen も href もなければ、名前を押せる要素にしない", () => {
    render(<TaskItem title="議事録を共有する" completed={false} onCompletedChange={() => {}} />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("完了、期限、担当がなければ、2行目を出さない", () => {
    const { container } = render(<TaskItem title="議事録を共有する" completed={false} onCompletedChange={() => {}} />);
    expect(container.querySelector(".text-muted-foreground")).toBeNull();
  });

  it("名前が空の項目を1回だけ知らせる", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = render(<TaskItem title=" " completed={false} onCompletedChange={() => {}} />);
    rerender(<TaskItem title=" " completed={false} onCompletedChange={() => {}} />);
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });
});
