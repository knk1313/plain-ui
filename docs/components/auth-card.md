# 認証カード

ログイン、登録、パスワードの再設定、確認のコードの入力の画面は、`AuthCard` の中にフォームを置いて作る。`AuthCard` は、カードの枠、見出し（`h1`）、見出しの下の補足、末尾の補足のリンクを、この順に並べる。

`AuthCard` が持つのは、枠と並びだけである。入力欄の組み合わせ、確かめ方、送信の処理は、使う側が `children` に `form` を渡し、`Field` で組む。外部のサービスでのログイン（Googleなど）のボタンは持たない。

## 4つの画面の型を作らない理由

`LoginCard` や `RegisterCard` のような、画面ごとの型は作らない。入力欄の組み合わせは、サービスごとに違う（ユーザー名かメールアドレスか、名前を聞くか、利用規約への同意があるか）。型を作ると、入力欄ごとの値、エラー、変更の処理を props で受け取ることになり、`Field` が持つ props（ラベル、エラー、補足の説明）を画面の型ごとに写すことになる。props が増え、合わない画面では使えない。

枠と並びだけを部品にすれば、見出しの大きさ、余白、補足のリンクの置き場所は、どの画面でもそろう。入力欄は、ほかのフォームと同じ `Field` と `Input` で組むので、新しく覚えることがない。4つの画面の組み方は、ストーリー（`ブロック/AuthCard`）と、下の[入力欄の autocomplete](#入力欄の-autocomplete) の表を写して使う。

| props | 値 | 決まり |
| --- | --- | --- |
| `title` | 文字列 | 画面の見出し（`h1`）。「ログイン」「アカウントの登録」のように、その画面でする操作を書く |
| `description` | 文字列などの要素 | 見出しの下に出す補足。「yamada@example.com に、6桁の確認のコードを送りました。」のように、見出しから分からないことだけを書く |
| `children` | 要素 | 入力欄と送信のボタンを並べた `form` |
| `footer` | 要素 | カードの末尾に出す補足のリンク。`TextLink` を含む文を `p` で渡す。2つ以上なら `p` を並べる |
| `className` | 余白と幅のクラス | 外側の配置だけに使う。幅は、既定で `max-w-md`（448px）までにする |

認証の画面では、カードが画面の主な内容なので、見出しを `h1` にする（[a11y.md](../a11y.md)）。カードを画面の中央に置くかどうかは、使う側のレイアウトで決める。

補足のリンクは、「パスワードを忘れた場合は、パスワードを再設定してください。」のような文の中に `TextLink` で置く。リンクの文言には、移動先が分かる言葉を使う（[writing.md](../writing.md)）。「コードを再送する」のような、ページを移動しない操作は、リンクにせず `Button` にする（[prohibitions.md](./prohibitions.md#ボタンとリンクを取り違えない) の COMPONENTS-001）。

## 入力欄の autocomplete

認証の入力欄には、内容に合った `autocomplete` を付ける。パスワードの管理ツールが、保存と自動入力の対象を正しく選び、スマートフォンでもワンタイムコードを自動で入れられる。

| 画面 | 入力欄 | 部品 | `type` | `autocomplete` |
| --- | --- | --- | --- | --- |
| ログイン | ユーザー名、メールアドレス | `Input` | `text`（メールアドレスだけなら `email`） | `username` |
| ログイン | パスワード | `PasswordInput` | 部品が決める | `current-password` |
| 登録 | ユーザー名 | `Input` | `text` | `username` |
| 登録 | メールアドレス | `Input` | `email` | `email`（ログインに使うなら `username`） |
| 登録 | パスワード | `PasswordInput` | 部品が決める | `new-password` |
| パスワードの再設定 | 新しいパスワード | `PasswordInput` | 部品が決める | `new-password` |
| 確認のコード | 確認のコード | `OtpInput` | 部品が決める | 部品が `one-time-code` を付ける |

ログインに使う名前（ユーザー名か、ログインに使うメールアドレス）には `username` を付ける。登録の画面とログインの画面で、同じ入力欄に同じ値を付ける。パスワードの再設定の画面には、どのアカウントのパスワードかをパスワードの管理ツールに伝えるため、`autocomplete="username"` の入力欄を `hidden` で置き、ユーザー名を入れておく。

ユーザー名とパスワードの入力欄には、`autoCapitalize="off"` と `spellCheck={false}` を付け、スマートフォンで先頭が大文字に変わらないようにする（`PasswordInput` は部品が付ける）。

## エラーと送信中

送信したときのエラーは、ほかのフォームと同じく、各入力欄の下に `Field` で出し、2つ以上ならフォームの先頭にまとめを出す（[form/submit-errors.md](../form/submit-errors.md)）。「ユーザー名かパスワードが違います。」のような、入力欄に結び付けられない失敗は、フォームの先頭に `Banner` の `danger` で出す（[form/submitting.md](../form/submitting.md)）。どちらの入力欄が違うかを書かないのは、登録されているユーザー名を探られないためである。

送信中は、送信のボタンに `pending` と、「ログイン中」のような `pendingLabel` を渡す。送信の処理の側でも、送信中は2回目を受け付けない（FORM-011）。

```tsx
<AuthCard
  title="ログイン"
  footer={
    <>
      <p>パスワードを忘れた場合は、<TextLink href="/reset">パスワードを再設定</TextLink>してください。</p>
      <p>アカウントがない場合は、<TextLink href="/register">アカウントを登録</TextLink>してください。</p>
    </>
  }
>
  <form noValidate onSubmit={submit} className="space-y-6">
    {failed && <Banner variant="danger">ユーザー名かパスワードが違います。入力した内容を確かめて、もう一度ログインしてください。</Banner>}
    <div className="space-y-4">
      <Field id="login-username" label="ユーザー名またはメールアドレス" error={errors.username}>
        <Input name="username" autoComplete="username" autoCapitalize="off" spellCheck={false} value={username} onChange={…} onBlur={…} />
      </Field>
      <Field id="login-password" label="パスワード" error={errors.password}>
        <PasswordInput name="password" autoComplete="current-password" value={password} onChange={…} onBlur={…} />
      </Field>
    </div>
    <Button type="submit" variant="primary" pending={submitting} pendingLabel="ログイン中" className="w-full">
      ログインする
    </Button>
  </form>
</AuthCard>
```

## パスワードの入力欄

パスワードは、`PasswordInput` で入力する。右端の切り替えのボタンで、入れた文字の表示と非表示を切り替える。認証の画面のほか、設定の画面でパスワードを変えるときにも使う。

| props | 値 | 決まり |
| --- | --- | --- |
| `autoComplete` | `current-password`、`new-password` | 必須。今のパスワードを入れるログインは `current-password`、新しく決める登録と再設定は `new-password` |
| `className` | 余白と幅のクラス | 外側の配置だけに使う |

`value`、`onChange`、`name`、`onBlur`、`disabled`、`minLength` のような `input` の標準の属性は、中の入力欄にそのまま渡す。`type` は部品が切り替えるので、受け取らない。ラベルとエラーは `Field` で付ける。

- 切り替えのボタンの名前は「パスワードを表示する」のまま変えず、表示しているかを `aria-pressed` で伝える。アイコンは、非表示の間は目、表示している間は斜線の付いた目にする
- 押した後も、フォーカスは切り替えのボタンに残す
- 囲んでいる `form` を送信したら、非表示に戻す。表示したまま送ると、ブラウザが入力の履歴に平文で残すことがある
- 入力欄が `disabled` の間は、切り替えのボタンも押せなくする
- 枠は `Input` と同じ高さ（44px）、角の丸み、枠線にする。切り替えのボタンは、見た目を32pxにして枠の内側に収め、押せる範囲は見えない領域で44pxに広げる（`SearchField` の消すボタンと同じ置き方）

## 禁止事項

### 認証の入力欄の autocomplete を省かない、取り違えない

決まり：`COMPONENTS-077`、検査：`review`

ユーザー名、パスワード、確認のコードの入力欄に、`autocomplete` を付けずに置かない。ログインのパスワードに `new-password` を付けるような取り違えもしない。パスワードの管理ツールが保存と自動入力の対象を選べず、利用者が長いパスワードを手で打つことになる（[a11y.md](../a11y.md#貼り付けを禁止しない) の「貼り付けを禁止しない」と同じく、管理ツールを使えるようにする）。[入力欄の autocomplete](#入力欄の-autocomplete) の表のとおりに付ける。`autocomplete="off"` も付けない。

```tsx
// NG：autocomplete がない。ログインのパスワードに new-password を付ける
<Input id="login-username" />
<PasswordInput autoComplete="new-password" />

// OK
<Input id="login-username" autoComplete="username" />
<PasswordInput autoComplete="current-password" />
```

### 新しいパスワードを、確かめるために2回入力させない

決まり：`COMPONENTS-078`、検査：`review`

登録やパスワードの再設定で、同じパスワードを「確認のため」にもう1つの入力欄で打たせない。打つ手間が倍になり、2つが合わないエラーで止まる。パスワードの管理ツールが作ったパスワードも、2つ目の欄には入らないことがある。入れた文字は、`PasswordInput` の切り替えのボタンで表示して確かめる。

```tsx
// NG
<Field id="password" label="パスワード"><PasswordInput autoComplete="new-password" … /></Field>
<Field id="password-confirm" label="パスワード（確認）"><PasswordInput autoComplete="new-password" … /></Field>

// OK
<Field id="password" label="パスワード" description="12文字以上で入力してください。">
  <PasswordInput autoComplete="new-password" … />
</Field>
```
