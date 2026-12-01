import { fireEvent, render, screen, within } from "@testing-library/react";
import { ErrorSummary } from "./ErrorSummary.js";

const items = [
  { id: "title", label: "タイトル", message: "タイトルを入力してください。" },
  { id: "body", label: "本文", message: "本文を入力してください。" },
];

describe("ErrorSummary", () => {
  it("件数と、ラベルとエラーの文言を組にしたリンクを、alert で伝える", () => {
    render(<ErrorSummary items={items} />);
    const alert = screen.getByRole("alert");
    expect(within(alert).getByText("2件の入力を直してください。")).toBeTruthy();
    const links = within(alert).getAllByRole("link");
    expect(links.map(link => link.textContent)).toEqual(["タイトル：タイトルを入力してください。", "本文：本文を入力してください。"]);
    expect(links[0]!.getAttribute("href")).toBe("#title");
  });

  it("noun で、件数の文の言葉を替える", () => {
    render(<ErrorSummary items={items} noun="回答" />);
    expect(screen.getByText("2件の回答を直してください。")).toBeTruthy();
  });

  it("空のときは何も描かない", () => {
    const { container } = render(<ErrorSummary items={[]} />);
    expect(container.innerHTML).toBe("");
  });

  it("リンクを押すと、URL を変えずに入力欄へフォーカスを移す", () => {
    render(
      <>
        <ErrorSummary items={items} />
        <input id="title" aria-label="タイトル" />
        <textarea id="body" aria-label="本文" />
      </>,
    );
    const before = window.location.hash;
    const link = screen.getByRole("link", { name: /本文：/ });
    const event = fireEvent.click(link);
    expect(event).toBe(false);
    expect(window.location.hash).toBe(before);
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "本文" }));
  });
});
