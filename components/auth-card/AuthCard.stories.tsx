import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { Banner } from "../banner/Banner.js";
import { Button } from "../button/Button.js";
import { Field } from "../field/Field.js";
import { Input } from "../input/Input.js";
import { OtpInput } from "../otp-input/OtpInput.js";
import { TextLink } from "../text-link/TextLink.js";
import { AuthCard } from "./AuthCard.js";
import { PasswordInput } from "./PasswordInput.js";

const meta = {
  title: "ブロック/AuthCard",
  component: AuthCard,
  args: { title: "ログイン", children: null },
  // 認証の画面では、カードを画面の中央に置く。置き方は使う側が決める
  decorators: [Story => <div className="flex justify-center"><Story /></div>],
} satisfies Meta<typeof AuthCard>;

export default meta;
type Story = StoryObj<typeof meta>;

type Errors = Record<string, string | undefined>;
type FieldInfo = { id: string; label: string };

// 送信したときのエラーのまとめ（docs/form/submit-errors.md）。2つ以上のときだけ、件数と各入力欄へのリンクを出す
function ErrorSummary({ fields, errors }: { fields: FieldInfo[]; errors: Errors }) {
  const list = fields.filter(field => errors[field.id]);
  if (list.length < 2) return null;
  return (
    <Banner variant="danger">
      <p>{list.length}件の入力を直してください。</p>
      <ul className="space-y-1">
        {list.map(field => (
          <li key={field.id}>
            <a
              href={`#${field.id}`}
              className="underline"
              onClick={event => {
                event.preventDefault();
                document.getElementById(field.id)?.focus();
              }}
            >
              {field.label}：{errors[field.id]}
            </a>
          </li>
        ))}
      </ul>
    </Banner>
  );
}

// 値、エラー、送信中、失敗を持つフォームの見本。送信はいつも失敗する（見本のため）
function useAuthForm(
  fields: FieldInfo[],
  initialValues: Record<string, string>,
  validate: (id: string, value: string) => string | undefined,
  initial: ScreenProps,
) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<Errors>(initial.initialErrors ?? {});
  const [submitted, setSubmitted] = useState(Boolean(initial.initialErrors));
  const [pending, setPending] = useState(initial.pending ?? false);
  const [failed, setFailed] = useState(initial.failed ?? false);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    // Enterキーでの送信も含め、送信中は2回目を受け付けない（docs/form/submitting.md）
    if (pending) return;
    const next = Object.fromEntries(fields.map(field => [field.id, validate(field.id, values[field.id] ?? "")]));
    setErrors(next);
    setSubmitted(true);
    // 画面の並びで最初のエラーの入力欄へフォーカスを移す（docs/form/submit-errors.md）
    const first = fields.find(field => next[field.id]);
    if (first) {
      document.getElementById(first.id)?.focus();
      return;
    }
    setPending(true);
    setFailed(false);
    setTimeout(() => {
      setPending(false);
      setFailed(true);
    }, 1500);
  };

  // 入力中は、エラーが出ている間だけ確かめ直す。離れたときは、いつも確かめる（docs/form/validation-timing.md）
  const change = (id: string, value: string) => {
    setValues(prev => ({ ...prev, [id]: value }));
    if (errors[id]) setErrors(prev => ({ ...prev, [id]: validate(id, value) }));
  };
  const blur = (id: string) => setErrors(prev => ({ ...prev, [id]: validate(id, values[id] ?? "") }));

  // 入力欄に渡す値と、変更と離れたときの処理
  const bind = (id: string) => ({
    value: values[id] ?? "",
    onChange: (event: ChangeEvent<HTMLInputElement>) => change(id, event.target.value),
    onBlur: () => blur(id),
  });

  // まとめは送信したときだけ作る。入力中に直ったエラーは、まとめからも外れる
  return { values, errors, summaryErrors: submitted ? errors : {}, pending, failed, submit, change, blur, bind };
}

type ScreenProps = { initialErrors?: Errors; pending?: boolean; failed?: boolean };

function LoginScreen(props: ScreenProps) {
  const fields = [
    { id: "login-username", label: "ユーザー名またはメールアドレス" },
    { id: "login-password", label: "パスワード" },
  ];
  const filled = !props.initialErrors;
  const form = useAuthForm(
    fields,
    { "login-username": filled ? "kondo" : "", "login-password": filled ? "correct-horse-battery" : "" },
    (id, value) => {
      if (value !== "") return undefined;
      return id === "login-username" ? "ユーザー名かメールアドレスを入力してください。" : "パスワードを入力してください。";
    },
    props,
  );
  return (
    <AuthCard
      title="ログイン"
      footer={
        <>
          <p>パスワードを忘れた場合は、<TextLink href="#reset">パスワードを再設定</TextLink>してください。</p>
          <p>アカウントがない場合は、<TextLink href="#register">アカウントを登録</TextLink>してください。</p>
        </>
      }
    >
      <form noValidate onSubmit={form.submit} className="space-y-6">
        {form.failed && <Banner variant="danger">ユーザー名かパスワードが違います。入力した内容を確かめて、もう一度ログインしてください。</Banner>}
        <ErrorSummary fields={fields} errors={form.summaryErrors} />
        <div className="space-y-4">
          <Field id="login-username" label="ユーザー名またはメールアドレス" error={form.errors["login-username"]}>
            <Input name="username" autoComplete="username" autoCapitalize="off" spellCheck={false} {...form.bind("login-username")} />
          </Field>
          <Field id="login-password" label="パスワード" error={form.errors["login-password"]}>
            <PasswordInput name="password" autoComplete="current-password" {...form.bind("login-password")} />
          </Field>
        </div>
        <Button type="submit" variant="primary" pending={form.pending} pendingLabel="ログイン中" className="w-full">
          ログインする
        </Button>
      </form>
    </AuthCard>
  );
}

function RegisterScreen(props: ScreenProps) {
  const fields = [
    { id: "register-username", label: "ユーザー名" },
    { id: "register-email", label: "メールアドレス" },
    { id: "register-password", label: "パスワード" },
  ];
  const form = useAuthForm(
    fields,
    { "register-username": "", "register-email": "", "register-password": "" },
    (id, value) => {
      if (id === "register-username") return value === "" ? "ユーザー名を入力してください。" : undefined;
      if (id === "register-email") return /^[^@\s]+@[^@\s]+$/.test(value) ? undefined : "メールアドレスを、name@example.com の形で入力してください。";
      return value.length >= 12 ? undefined : "パスワードを12文字以上で入力してください。";
    },
    props,
  );
  return (
    <AuthCard
      title="アカウントの登録"
      description="すべての項目が必須です。"
      footer={<p>アカウントがある場合は、<TextLink href="#login">ログイン</TextLink>してください。</p>}
    >
      <form noValidate onSubmit={form.submit} className="space-y-6">
        {form.failed && <Banner variant="danger">登録できませんでした。時間をおいてもう一度登録してください。</Banner>}
        <ErrorSummary fields={fields} errors={form.summaryErrors} />
        <div className="space-y-4">
          <Field id="register-username" label="ユーザー名" error={form.errors["register-username"]}>
            <Input name="username" autoComplete="username" autoCapitalize="off" spellCheck={false} {...form.bind("register-username")} />
          </Field>
          <Field id="register-email" label="メールアドレス" error={form.errors["register-email"]}>
            <Input type="email" name="email" autoComplete="email" {...form.bind("register-email")} />
          </Field>
          <Field id="register-password" label="パスワード" error={form.errors["register-password"]} description="12文字以上で入力してください。">
            <PasswordInput name="password" autoComplete="new-password" {...form.bind("register-password")} />
          </Field>
        </div>
        <Button type="submit" variant="primary" pending={form.pending} pendingLabel="登録中" className="w-full">
          登録する
        </Button>
      </form>
    </AuthCard>
  );
}

function ResetScreen(props: ScreenProps) {
  const fields = [{ id: "reset-password", label: "新しいパスワード" }];
  const form = useAuthForm(
    fields,
    { "reset-password": "" },
    (_id, value) => (value.length >= 12 ? undefined : "パスワードを12文字以上で入力してください。"),
    props,
  );
  return (
    <AuthCard
      title="パスワードの再設定"
      description="kondo のアカウントに、新しいパスワードを設定します。"
      footer={<p>再設定をやめる場合は、<TextLink href="#login">ログインの画面</TextLink>に戻ってください。</p>}
    >
      <form noValidate onSubmit={form.submit} className="space-y-6">
        {form.failed && <Banner variant="danger">再設定のリンクの期限が切れています。もう一度、再設定のメールを送ってください。</Banner>}
        {/* パスワードの管理ツールが、どのアカウントのパスワードかを分かるように、ユーザー名を見えない入力欄で置く */}
        <input type="text" name="username" autoComplete="username" value="kondo" readOnly hidden />
        <Field id="reset-password" label="新しいパスワード" error={form.errors["reset-password"]} description="12文字以上で入力してください。">
          <PasswordInput name="new-password" autoComplete="new-password" {...form.bind("reset-password")} />
        </Field>
        <Button type="submit" variant="primary" pending={form.pending} pendingLabel="設定中" className="w-full">
          パスワードを設定する
        </Button>
      </form>
    </AuthCard>
  );
}

function VerifyScreen(props: ScreenProps) {
  const fields = [{ id: "verify-code", label: "確認のコード" }];
  const form = useAuthForm(
    fields,
    { "verify-code": props.initialErrors ? "4829" : "" },
    (_id, value) => (value.length === 6 ? undefined : "6桁の確認のコードを入力してください。"),
    props,
  );
  return (
    <AuthCard
      title="確認のコードの入力"
      description="kondo@example.com に、6桁の確認のコードを送りました。"
      footer={<p>メールが届かない場合は、<TextLink href="#register">登録したメールアドレス</TextLink>を確かめてください。</p>}
    >
      <form noValidate onSubmit={form.submit} className="space-y-6">
        {form.failed && <Banner variant="danger">確認のコードが違います。メールに書かれたコードを確かめて、もう一度入力してください。</Banner>}
        <Field id="verify-code" label="確認のコード" error={form.errors["verify-code"]} description="メールで届いた6桁の数字を入力してください。">
          <OtpInput
            name="code"
            value={form.values["verify-code"] ?? ""}
            onChange={value => form.change("verify-code", value)}
            onBlur={() => form.blur("verify-code")}
          />
        </Field>
        <Button type="submit" variant="primary" pending={form.pending} pendingLabel="確認中" className="w-full">
          確認する
        </Button>
      </form>
    </AuthCard>
  );
}

export const Login: Story = { name: "ログイン", render: () => <LoginScreen /> };
export const Register: Story = { name: "登録", render: () => <RegisterScreen /> };
export const Reset: Story = { name: "パスワードの再設定", render: () => <ResetScreen /> };
export const Verify: Story = { name: "確認のコード", render: () => <VerifyScreen /> };

export const LoginErrors: Story = {
  name: "ログイン：送信したときのエラー",
  render: () => (
    <LoginScreen
      initialErrors={{
        "login-username": "ユーザー名かメールアドレスを入力してください。",
        "login-password": "パスワードを入力してください。",
      }}
    />
  ),
};
export const LoginFailed: Story = { name: "ログイン：失敗", render: () => <LoginScreen failed /> };
export const LoginPending: Story = { name: "ログイン：送信中", render: () => <LoginScreen pending /> };
export const RegisterErrors: Story = {
  name: "登録：送信したときのエラー",
  render: () => (
    <RegisterScreen
      initialErrors={{
        "register-username": "ユーザー名を入力してください。",
        "register-email": "メールアドレスを、name@example.com の形で入力してください。",
        "register-password": "パスワードを12文字以上で入力してください。",
      }}
    />
  ),
};
export const VerifyError: Story = {
  name: "確認のコード：エラー",
  render: () => <VerifyScreen initialErrors={{ "verify-code": "6桁の確認のコードを入力してください。" }} />,
};
export const PasswordShown: Story = {
  name: "パスワードを表示した",
  render: () => <LoginScreen />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "パスワードを表示する" }));
  },
};
