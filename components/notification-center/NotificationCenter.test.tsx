import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { installPopoverPolyfill, isPopoverOpen } from "../../test/popover.js";
import { Button } from "../button/Button.js";
import { NotificationCenter, type NotificationCenterItem } from "./NotificationCenter.js";

installPopoverPolyfill();

const now = new Date(2026, 11, 1, 15, 0);
const minutesAgo = (minutes: number) => new Date(now.getTime() - minutes * 60 * 1000);

const items: NotificationCenterItem[] = [
  { id: "n-3", unread: true, href: "#/documents/42", title: "山田さんが「議事録」を共有しました。", body: "閲覧と編集ができます。", time: minutesAgo(3) },
  { id: "n-2", unread: true, href: "#/documents/40", title: "佐藤さんが編集を求めています。", time: minutesAgo(45) },
  { id: "n-1", href: "#/documents/39", title: "コメントが付きました。", time: minutesAgo(5 * 60) },
];

// 通知のパネル。開くボタンのツールチップも popover（manual）なので、auto のものを選ぶ
function popover() {
  return document.querySelector<HTMLElement>('[popover="auto"]')!;
}

function open() {
  const button = screen.getByRole("button", { name: /^通知/ });
  act(() => {
    button.focus();
    fireEvent.click(button);
  });
  return button;
}

describe("NotificationCenter", () => {
  it("開くボタンに未読の件数を数で出し、読み上げでは「通知、未読2件」と読む", () => {
    render(<NotificationCenter notifications={items} now={now} onMarkAllAsRead={() => {}} />);
    const button = screen.getByRole("button", { name: "通知、未読2件" });
    expect(within(button).getByText("2").getAttribute("aria-hidden")).toBe("true");
  });

  it("開くボタンはベルのアイコンだけのボタンにし、名前「通知」をツールチップでも示す", () => {
    render(<NotificationCenter notifications={items} now={now} onMarkAllAsRead={() => {}} />);
    const button = screen.getByRole("button", { name: "通知、未読2件" });
    expect(button.querySelector("svg.lucide-bell")?.getAttribute("aria-hidden")).toBe("true");
    const tooltip = document.getElementById(button.getAttribute("aria-describedby") ?? "");
    expect(tooltip?.getAttribute("role")).toBe("tooltip");
    expect(tooltip?.textContent).toBe("通知");
  });

  it("未読がなければ、開くボタンに件数を出さない", () => {
    render(<NotificationCenter notifications={items.map(item => ({ ...item, unread: false }))} now={now} onMarkAllAsRead={() => {}} />);
    expect(screen.getByRole("button", { name: "通知" })).toBeTruthy();
  });

  it("未読が99件より多いときは「99+」と出し、読み上げでは正確な件数を読む", () => {
    const many = Array.from({ length: 120 }, (_, index) => ({ id: `n-${index}`, unread: true, title: "コメントが付きました。", time: now }));
    render(<NotificationCenter notifications={many} now={now} onMarkAllAsRead={() => {}} />);
    const button = screen.getByRole("button", { name: "通知、未読120件" });
    expect(within(button).getByText("99+")).toBeTruthy();
  });

  it("開くと「通知」という名前のパネルに、見出しと通知の一覧を出す", () => {
    render(<NotificationCenter notifications={items} now={now} onMarkAllAsRead={() => {}} />);
    open();
    const dialog = screen.getByRole("dialog", { name: "通知" });
    expect(within(dialog).getByRole("heading", { name: "通知" })).toBeTruthy();
    const list = within(dialog).getByRole("list");
    expect(within(list).getAllByRole("listitem")).toHaveLength(3);
    expect(within(list).getByRole("link", { name: "未読：山田さんが「議事録」を共有しました。" })).toBeTruthy();
    expect(within(list).getByRole("link", { name: "コメントが付きました。" })).toBeTruthy();
    expect(within(list).getByText("3分前")).toBeTruthy();
  });

  it("「すべて既読にする」を押すと onMarkAllAsRead を呼び、フォーカスをパネルの見出しへ移す", () => {
    const onMarkAllAsRead = vi.fn();
    render(<NotificationCenter notifications={items} now={now} onMarkAllAsRead={onMarkAllAsRead} />);
    open();
    const button = screen.getByRole("button", { name: "すべて既読にする" });
    act(() => {
      button.focus();
      fireEvent.click(button);
    });
    expect(onMarkAllAsRead).toHaveBeenCalledOnce();
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "通知" }));
    expect(isPopoverOpen(popover())).toBe(true);
  });

  it("未読がなければ「すべて既読にする」を出さない", () => {
    render(<NotificationCenter notifications={items.map(item => ({ ...item, unread: false }))} now={now} onMarkAllAsRead={() => {}} />);
    open();
    expect(screen.queryByRole("button", { name: "すべて既読にする" })).toBeNull();
  });

  it("通知を押して開くと、その通知を渡して onOpen を呼び、パネルを閉じて開くボタンへフォーカスを戻す", () => {
    const onOpen = vi.fn();
    render(<NotificationCenter notifications={items} now={now} onOpen={onOpen} onMarkAllAsRead={() => {}} />);
    const trigger = open();
    const link = screen.getByRole("link", { name: "未読：佐藤さんが編集を求めています。" });
    act(() => {
      link.focus();
      fireEvent.click(link);
    });
    expect(onOpen).toHaveBeenCalledOnce();
    expect(onOpen.mock.calls[0][0].id).toBe("n-2");
    expect(isPopoverOpen(popover())).toBe(false);
    expect(document.activeElement).toBe(trigger);
  });

  it("通知の中の操作のボタンを押しても、パネルを閉じない", () => {
    const onApprove = vi.fn();
    const withAction = [{ ...items[1], actions: <Button size="sm" onClick={onApprove}>承認する</Button> }];
    render(<NotificationCenter notifications={withAction} now={now} onMarkAllAsRead={() => {}} />);
    open();
    fireEvent.click(screen.getByRole("button", { name: "承認する" }));
    expect(onApprove).toHaveBeenCalledOnce();
    expect(isPopoverOpen(popover())).toBe(true);
  });

  it("0件のときは、一覧の代わりに空の状態を出す", () => {
    render(<NotificationCenter notifications={[]} now={now} onMarkAllAsRead={() => {}} />);
    open();
    const dialog = screen.getByRole("dialog", { name: "通知" });
    expect(within(dialog).getByText("まだ通知はありません。")).toBeTruthy();
    expect(within(dialog).queryByRole("list")).toBeNull();
    expect(within(dialog).queryByRole("button")).toBeNull();
  });

  it("768px 未満では、パネルを幅いっぱいに広げるクラスを付ける（z- は付けない）", () => {
    render(<NotificationCenter notifications={items} now={now} onMarkAllAsRead={() => {}} />);
    const classes = popover().className.split(" ");
    expect(classes).toContain("w-96");
    expect(classes).toContain("max-md:justify-self-stretch");
    expect(classes).toContain("max-md:[position-area:block-end_span-all]");
    expect(classes.some(name => name.startsWith("z-"))).toBe(false);
  });
});
