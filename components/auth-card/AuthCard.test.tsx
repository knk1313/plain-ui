import { fireEvent, render, screen } from "@testing-library/react";
import { Field } from "../field/Field.js";
import { TextLink } from "../text-link/TextLink.js";
import { AuthCard, PasswordInput } from "./index.js";

describe("AuthCard", () => {
  it("見出しを h1 にし、補足、中身、補足のリンクをこの順に並べる", () => {
    const { container } = render(
      <AuthCard
        title="ログイン"
        description="登録したユーザー名でログインします。"
        footer={<p>パスワードを忘れた場合は、<TextLink href="/reset">パスワードを再設定</TextLink>してください。</p>}
      >
        <form aria-label="ログイン" />
      </AuthCard>,
    );
    expect(screen.getByRole("heading", { level: 1, name: "ログイン" })).toBeTruthy();
    expect(screen.getByText("登録したユーザー名でログインします。")).toBeTruthy();
    expect(screen.getByRole("link", { name: "パスワードを再設定" }).getAttribute("href")).toBe("/reset");
    const text = container.textContent ?? "";
    expect(text.indexOf("登録したユーザー名")).toBeLessThan(text.indexOf("パスワードを忘れた"));
  });

  it("補足と補足のリンクを省いたときは、その要素を出さない", () => {
    const { container } = render(
      <AuthCard title="確認のコードの入力">
        <form />
      </AuthCard>,
    );
    expect(container.querySelectorAll("p")).toHaveLength(0);
  });
});

function Password({ autoComplete = "current-password", error }: { autoComplete?: "current-password" | "new-password"; error?: string }) {
  return (
    <form noValidate onSubmit={event => event.preventDefault()}>
      <Field id="password" label="パスワード" error={error}>
        <PasswordInput autoComplete={autoComplete} defaultValue="correct-horse" />
      </Field>
      <button type="submit">ログインする</button>
    </form>
  );
}

const input = () => document.getElementById("password") as HTMLInputElement;
const toggle = () => screen.getByRole("button", { name: "パスワードを表示する" });

describe("PasswordInput", () => {
  it("type=password にし、渡した autocomplete を付け、Field のラベルとエラーを入力欄に結ぶ", () => {
    render(<Password autoComplete="new-password" error="パスワードを12文字以上で入力してください。" />);
    expect(input().type).toBe("password");
    expect(input().getAttribute("autocomplete")).toBe("new-password");
    expect(screen.getByLabelText("パスワード")).toBe(input());
    expect(input().getAttribute("aria-invalid")).toBe("true");
    expect(input().getAttribute("aria-describedby")).toBe("password-error");
  });

  it("切り替えのボタンで表示と非表示を替え、名前は変えずに aria-pressed で伝える", () => {
    render(<Password />);
    expect(toggle().getAttribute("aria-pressed")).toBe("false");
    expect(toggle().getAttribute("type")).toBe("button");
    fireEvent.click(toggle());
    expect(input().type).toBe("text");
    expect(toggle().getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(toggle());
    expect(input().type).toBe("password");
  });

  it("表示している間も、先頭の大文字への変換と綴りの直しを止める", () => {
    render(<Password />);
    fireEvent.click(toggle());
    expect(input().getAttribute("autocapitalize")).toBe("off");
    expect(input().getAttribute("spellcheck")).toBe("false");
  });

  it("囲んでいる form を送信したら、非表示に戻す", () => {
    render(<Password />);
    fireEvent.click(toggle());
    expect(input().type).toBe("text");
    fireEvent.submit(input().form!);
    expect(input().type).toBe("password");
    expect(toggle().getAttribute("aria-pressed")).toBe("false");
  });

  it("入力欄を押せないときは、切り替えのボタンも押せない", () => {
    render(<PasswordInput aria-label="パスワード" autoComplete="current-password" disabled />);
    expect(toggle().getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(toggle());
    expect(screen.getByLabelText("パスワード").getAttribute("type")).toBe("password");
  });
});
