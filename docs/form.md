# フォーム

このドキュメントでは、フォームの入力を確かめる時機とエラーを消す時機、送信したときの複数のエラー、保存していない変更、長いフォームの分け方、送信中と送信後、入力欄に添える情報の使い分けを決める。

入力欄の描き方（ラベル、必須の示し方、エラーを出す位置、入力欄の種類）と、通知や確認のダイアログの部品は [components.md](./components.md) に書く。エラーや通知の文言は [writing.md](./writing.md) に書く。送信のボタンを押せるまま残す決まりは、[interaction.md](./interaction.md) の「理由を書かずに押せなくしない」に書く。フォームに限らない、処理中と結果の示し方は、[interaction.md](./interaction.md) の「処理中」と「結果と復帰」に書く。

## 入力を確かめる時機

入力は、送信したときと、入力欄から離れたとき（`blur`）に確かめる。送信したときは、まだ触れていない入力欄も含めて、すべての入力欄を確かめる。

入力中は、まだエラーの出ていない入力欄を確かめない。入力の途中の値は、書き終えた値と違う形をしていることが多い。たとえば、メールアドレスを1文字目から確かめると、書き終える前に「メールアドレスの形で入力してください。」と出る。入力する人は間違えていないのに、叱られることになる。

入力欄から離れたときは、その入力欄を書き終えたとみなせる。この時機に確かめると、入力する人は、次の入力欄へ進む前に間違いを見つけられる。

| 時機 | エラーの出ていない入力欄 | エラーの出ている入力欄 |
| --- | --- | --- |
| 入力中 | 確かめない | 確かめ直し、直ったらすぐにエラーを消す |
| 入力欄から離れたとき | 確かめる | 確かめ直す |
| 送信したとき | 確かめる | 確かめ直す |

## エラーを消す時機

一度エラーが出た入力欄だけは、入力中にも確かめ直す。直ったら、入力欄から離れるのを待たずに、すぐにエラーを消す。まだ直っていなければ、今の値に合うエラーを出す。

エラーの出ている入力欄では、入力する人はエラーを直そうとしている。入力中に確かめ直すと、直せたことがその場で分かる。離れるまでエラーを残すと、直したのに直っていないように見える。

## エラーと読み上げ

エラーを出している間だけ、入力欄に `aria-invalid="true"` を付け、`aria-describedby` からエラーの `id` を指す。読み上げでは、入力欄に移ったときに、エラーがあることと、エラーの文言が伝わる。

エラーを消すときは、エラーの文言と一緒に、`aria-invalid` と、`aria-describedby` の中のエラーの `id` を外す。補足の説明を `aria-describedby` で指しているときは、説明の `id` は残す。

入力欄から離れたときや入力中に、エラーが出た・変わった・消えたときは、フォーカスを動かさずに、`aria-live="polite"` で控えめに読み上げる。入力欄に戻らなくても、離れた入力欄にエラーが出たことと、直せたことが伝わる。`polite` にするのは、入力中の読み上げを遮らないためである。エラーが消えたことは、文言を外すだけでは読み上げられないので、見えない文言（「エラーが直りました。」）を少しの間だけ領域に入れて伝える。

読み上げの領域は、エラーがないときもページに置いておく。領域が文言と一緒に後から入ると、読み上げられないことがある。

送信したときに出たエラーは、各入力欄の領域では読ませない。送信したときは、エラーのまとめ（`role="alert"`）と、最初のエラーの入力欄へ移したフォーカス（`aria-describedby`）で伝わる（[送信したときのエラー](#送信したときのエラー)）。各入力欄の領域でも読ませると、同じエラーを2回聞くことになり、エラーが多いと、まとめの読み上げが後ろのエラーに埋もれる。

| 時機 | 各入力欄のエラーの読み上げ | まとめ |
| --- | --- | --- |
| 入力中、入力欄から離れたとき | 出た・変わった・消えたエラーを `polite` で読む | 出さない |
| 送信したとき | 読まない。フォーカスを移した入力欄のエラーだけが `aria-describedby` で伝わる | エラーが2つ以上なら `role="alert"` で読む |

`Field` は、`error` を渡している間、入力欄に `aria-invalid` を付け、`aria-describedby` からエラーを指す。`error` を省くと、どちらも外す。確かめる時機とエラーを消す時機は、`Field` を使う画面の側で、この決まりに沿って決める。

読み上げは `FieldError` が受け持つ。`Field` は `FieldError` をいつも置き、エラーがないときは空の領域だけを出す。`FieldError` は、囲んでいる `form` の送信（`submit`）を受けると、次にフォームのどこかで入力する（`input` か `change`）まで、領域の読み上げを止める（`aria-live="off"`）。送信の後にサーバーから返ったエラーも、この間に出るので読ませない。画面の側で読み上げを切り替える必要はない。送信のボタンを `type="submit"` にし、`form` の `onSubmit` で確かめる。`onClick` で確かめると、送信と分からず、各入力欄の領域でも読み上げる。

```tsx
<Field id="email" label="共有する相手のメールアドレス" error={error}>
  <Input
    type="email"
    value={email}
    onChange={e => {
      setEmail(e.target.value);
      // エラーが出ている間だけ、入力中にも確かめ直す
      if (error) setError(validateEmail(e.target.value));
    }}
    onBlur={() => setError(validateEmail(email))}
  />
</Field>
```

## 送信したときのエラー

送信したときにエラーがあれば、送信を止め、画面の並びで最初のエラーの入力欄へフォーカスを移す。エラーが1つだけのときも移す。フォーカスが送信のボタンに残ると、どこを直せばよいかを、画面を見回して探すことになる。入力欄に移ると、読み上げでもエラーの文言が伝わる（[エラーと読み上げ](#エラーと読み上げ)）。

エラーが2つ以上あれば、フォームの先頭に、エラーのまとめを出す。まとめには、件数と、各入力欄へのリンクを書く。最初の入力欄を直しても、ほかに何件あるかが分かり、離れた入力欄へもすぐに移れる。まとめは、`Banner` の `danger` で出す。`danger` のバナーは `role="alert"` を持ち、出たときに読み上げられる。

| エラーの数 | フォーカス | まとめ |
| --- | --- | --- |
| 1つ | そのエラーの入力欄へ移す | 出さない |
| 2つ以上 | 画面の並びで最初のエラーの入力欄へ移す | フォームの先頭に出す |

まとめを、入力欄の下に出すエラーの代わりにしない。各入力欄のすぐ下にも、エラーを出す（[components.md](./components.md) の「入力のエラーを入力欄から離さない」）。

- リンクの文言は、ラベルとエラーの文言を組にする（「タイトル：タイトルを入力してください。」）
- リンクを押したら、その入力欄へフォーカスを移す。`href` に入力欄の `id` を `#` 付きで渡し、`onClick` で移動を止めて（`preventDefault`）、入力欄の `focus()` を呼ぶ。URLの `#` の後ろで画面を切り替えるアプリでも、画面が変わらないようにするためである
- 入力中にエラーが直ったら、まとめからもその項目を外し、件数を合わせる。すべて直ったら、まとめを消す
- まとめは、送信したときだけ作る。入力欄から離れたときに出たエラーでは、まとめを出さない

ブラウザの入力の検査（`required` や `type="email"` で出る吹き出し）は使わない。`form` に `noValidate` を付ける。付けないと、送信したときにブラウザの吹き出しが先に出て、入力欄の下のエラーも、まとめも出ない。

```tsx
<form noValidate onSubmit={submit} className="space-y-6">
  {errors.length >= 2 && (
    <Banner variant="danger">
      <p>{errors.length}件の入力を直してください。</p>
      <ul className="space-y-1">
        {errors.map(e => (
          <li key={e.id}>
            <a
              href={`#${e.id}`}
              className="underline"
              onClick={event => {
                event.preventDefault();
                document.getElementById(e.id)?.focus();
              }}
            >
              {e.label}：{e.message}
            </a>
          </li>
        ))}
      </ul>
    </Banner>
  )}
  …
</form>

// submit の中で、確かめた後に、画面の並びで最初のエラーの入力欄へフォーカスを移す
if (errors.length > 0) {
  document.getElementById(errors[0].id)?.focus();
  return;
}
```

サーバーで見つかった入力のエラー（「このメールアドレスは登録されていません。」など）も、入力欄に結び付けられるものは、送信したときのエラーと同じに扱う。入力欄に結び付けられない失敗は、[送信中と送信後](#送信中と送信後)の失敗として扱う。

## 保存していない変更

保存していない変更があるまま画面を離れようとしたときは、離れる前に確認する。入力した内容を、うっかり失わないようにする。

保存していない変更とは、今の値が、開いたとき（最後に保存したとき）の値と違うことをいう。入力欄に触れたかどうかでは決めない。入力して元の値に戻したときは、変更がないものとして扱い、確認しない。

確かめ方は、離れ方で分ける。

| 離れ方 | 確認の仕方 |
| --- | --- |
| アプリの中の移動（ナビゲーションのリンク、パンくずリスト、戻り先のリンク） | 確認のダイアログ（`ConfirmDialog`） |
| タブやウィンドウを閉じる、再読み込みする、アプリの外へ移る | ブラウザの確認（`beforeunload`） |

確認のダイアログは、次の文言にする（[writing.md](./writing.md) の「ボタンと確認」）。開いた直後のフォーカスは、`ConfirmDialog` がキャンセルのボタンに置く。キャンセルを押したら、移動をやめ、フォームに留まる。

| 位置 | 文言 |
| --- | --- |
| タイトル | `保存していない変更を破棄しますか？` |
| 本文 | `移動すると、入力した内容は元に戻せません。` |
| ボタン | `キャンセル`、`変更を破棄する` |

ブラウザの確認は、文言を変えられない。`beforeunload` の処理は、保存していない変更がある間だけ登録し、保存したら外す。いつも登録していると、変更がなくても確認が出る。また、登録している間は、ブラウザが戻るときの表示の保存（back/forward cache）を使えないことがある。

```tsx
useEffect(() => {
  if (!dirty) return;
  const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
  window.addEventListener("beforeunload", onBeforeUnload);
  return () => window.removeEventListener("beforeunload", onBeforeUnload);
}, [dirty]);
```

変更がないときと、保存した後は、確認しない。確認するたびに、利用者は手を止めて選ぶことになり、慣れると読まずに押すようになる（[interaction.md](./interaction.md) の「軽い操作に確認のダイアログを出さない」）。

## 長いフォームの分け方

項目が多いフォームは、見出しで区切って1画面に置く形と、手順（ステップ）に分ける形のどちらかにする。どちらも残し、使う場面で選ぶ。

| 形 | 選ぶ場面 |
| --- | --- |
| 見出しで区切る | 既にある内容の編集や、設定の画面。項目を行き来して見直す。項目どうしの順に決まりがない |
| 手順に分ける | 初めて作るときに一度だけ通る流れ。前の手順の答えで、後で聞くことが変わる |

迷ったら、見出しで区切る形にする。手順に分けると、全体の量と、前の手順で入れた値が見えなくなる。

どちらの形も、後で部品を用意する。部品ができるまでは、次の決まりに沿って画面の側で組む。

### 見出しで区切る

- まとまりごとに見出しを付ける。見出しの階層は、ページの見出しに続けて選ぶ（[a11y.md](./a11y.md) の「見出しの階層を大きさで選ばない」）
- 送信のボタンは、フォームの末尾に1つ置く。まとまりごとに保存のボタンを置かない
- 確かめる時機とエラーのまとめは、1つのフォームとして、この決まりのとおりにする

### 手順に分ける

- 今の手順と、手順の数を示す。手順の名前を並べ、今の手順を示し、見出しにも「手順2/3：共有の範囲」のように書く
- 「次の手順へ進む」を押したら、その手順の入力を確かめる。確かめ方は、送信したときと同じにする（[送信したときのエラー](#送信したときのエラー)）。エラーがあれば、次の手順へ進まない
- 手順を移ったら、新しい手順の見出しへフォーカスを移す。見出しには `tabIndex={-1}` を付ける
- 「前の手順に戻る」を押しても、入力した内容を保つ。後の手順で入れた値も、もう一度進んだときに残す
- 送信のボタンは最後の手順に置き、押すと何が起きるかを書く（「ドキュメントを共有する」）
- 保存していない変更は、手順をまたいで1つのフォームとして扱う（[保存していない変更](#保存していない変更)）

## 送信中と送信後

送信中は、送信のボタンを押せなくし、ボタンの中にスピナーと「保存中」のような文言を出す（[components.md](./components.md) の「スピナー」）。ボタンの中の文言が、押せない理由になる（[interaction.md](./interaction.md) の「状態の見た目」）。二重に送信しないように、Enterキーでの送信も含め、送信の処理の側でも、送信中は2回目を受け付けない。

送信の結果は、次のように伝える。

| 結果 | 伝え方 | 入力 |
| --- | --- | --- |
| 成功 | トーストで「週次の定例の議事録を共有しました。」のように伝える（[writing.md](./writing.md) の「結果の通知をあいまいにしない」） | 保存した値を、保存していない変更の基準にする |
| 入力のエラー | 入力欄の下とエラーのまとめで伝える（[送信したときのエラー](#送信したときのエラー)） | 消さない |
| それ以外の失敗（通信、サーバー） | フォームの上に `Banner` の `danger` で、もう一度試せるかを書く | 消さない |

成功したときも、結果は操作した場所で見せる。編集のダイアログなら閉じて、更新された内容を見せ、トーストで短く補う（[interaction.md](./interaction.md) の「結果を別の場所でだけ伝えない」）。

失敗のバナーは、もう一度送信するまで残す。対応が必要な失敗をトーストにしない（[components.md](./components.md) の「対応が必要な通知をトーストで消さない」）。失敗しても、入力した内容を消さない（[interaction.md](./interaction.md) の「失敗したときに入力内容を消さない」）。

```tsx
const submit = async (event: FormEvent) => {
  event.preventDefault();
  // Enterキーでの送信も含め、送信中は2回目を受け付けない
  if (submitting) return;
  // 確かめて、エラーがあれば最初のエラーの入力欄へフォーカスを移して止める（送信したときのエラー）
  setSubmitting(true);
  setFailed(false);
  try {
    await share(values);
    toast(`${title}を共有しました。`);
  } catch {
    setFailed(true);
  } finally {
    setSubmitting(false);
  }
};

<form noValidate onSubmit={submit} className="space-y-6">
  {failed && <Banner variant="danger">共有できませんでした。時間をおいてもう一度共有してください。</Banner>}
  …
  <Button type="submit" variant="primary" pending={submitting} pendingLabel="共有中">
    ドキュメントを共有する
  </Button>
</form>
```

## プレースホルダ、初期値、補足の説明

入力欄に添える情報は、役割で使い分ける。

| 種類 | 使う場面 | 書くこと |
| --- | --- | --- |
| プレースホルダ | 入力例があると、何を入れるかが分かりやすいとき | 入力例だけ（`週次の定例の議事録`） |
| 補足の説明 | 入力の形式、影響の範囲、入れなかったときの挙動のように、ラベルから分からないことがあるとき | 入力欄の下に、文で書く |
| 初期値 | 多くの人がそのまま使う値があるとき | その値（共有の権限の「閲覧のみ」など） |

プレースホルダは、入力すると消える。入力した後も必要な説明（「255文字以内で入力してください。」）は、プレースホルダに書かず、補足の説明にする（[writing.md](./writing.md) の「必要な情報をプレースホルダだけに書かない」）。ラベルの代わりにもしない（[components.md](./components.md) の「入力欄をプレースホルダだけにしない」）。

補足の説明は、入力欄の下に置き、入力欄の `aria-describedby` から `id` で指す。エラーが出たときは、エラーを入力欄のすぐ下に出し、補足の説明はその下に残す。エラーを消すときも、補足の説明の `id` は残す（[エラーと読み上げ](#エラーと読み上げ)）。

`Field` には、補足の説明を `description` で渡す。`Field` は、入力欄、エラー、補足の説明の順に並べ、入力欄の `aria-describedby` から、エラーと補足の説明の `id` をこの順に指す。エラーがないときは、補足の説明の `id` だけを指す。

```tsx
<Field id="folder-name" label="フォルダ名" error={error} description="255文字以内で入力してください。">
  <Input placeholder="議事録" />
</Field>
```

初期値は、多くの人がそのまま使う値のときだけ入れる。そうでないときは空にして、選ばせる。名前やメールアドレスのような、人によって違う値や、同意のように、本人が決めることには入れない。入力例を初期値として入れると、消してから入力する手間が増え、消し忘れた例がそのまま送信される。

## 禁止事項

### 入力中に、エラーの出ていない入力欄を確かめない

決まり：`FORM-001`、検査：`review`

入力するたびに、すべての入力欄を確かめない。書き終える前の値でエラーが出て、入力する人は間違えていないのに叱られる。入力欄から離れたときと、送信したときに確かめる。

```tsx
// NG：1文字目からエラーが出る
<Input
  type="email"
  value={email}
  onChange={e => {
    setEmail(e.target.value);
    setError(validateEmail(e.target.value));
  }}
/>

// OK：離れたときに確かめ、エラーが出ている間だけ入力中にも確かめ直す
<Input
  type="email"
  value={email}
  onChange={e => {
    setEmail(e.target.value);
    if (error) setError(validateEmail(e.target.value));
  }}
  onBlur={() => setError(validateEmail(email))}
/>
```

### 直ったエラーを、離れるまで残さない

決まり：`FORM-002`、検査：`review`

エラーの出ている入力欄を、離れたときや送信したときにだけ確かめ直さない。直した後もエラーが残り、直せたかどうかが分からない。入力中にも確かめ直し、直ったらすぐに消す。

```tsx
// NG：直しても、入力欄から離れるまでエラーが消えない
<Input value={title} onChange={e => setTitle(e.target.value)} onBlur={() => setError(validateTitle(title))} />

// OK：エラーが出ている間は、入力中にも確かめ直す
<Input
  value={title}
  onChange={e => {
    setTitle(e.target.value);
    if (error) setError(validateTitle(e.target.value));
  }}
  onBlur={() => setError(validateTitle(title))}
/>
```

### 入力中の値から `aria-invalid` を付けない

決まり：`FORM-003`、検査：`review`

入力中の値が正しい形かどうかから、`aria-invalid` を付けない。エラーを見せていないのに、読み上げでは入力欄が誤りと伝わる。エラーを出している間だけ付ける。

```tsx
// NG：確かめる前から、入力中の値で aria-invalid が付く
<Input type="email" value={email} aria-invalid={!isEmail(email)} />

// OK：エラーを出している間だけ付ける
<Field id="email" label="共有する相手のメールアドレス" error={error}>
  <Input type="email" value={email} />
</Field>
```

### エラーを消した後に、属性を残さない

決まり：`FORM-004`、検査：`review`

エラーの文言を消した後に、`aria-invalid` や、エラーを指す `aria-describedby` を残さない。直した後も、読み上げでは入力欄が誤りと伝わる。文言と一緒に外す。

```tsx
// NG：文言は消えたが、属性が残る
<input id="title" aria-invalid="true" aria-describedby="title-help title-error" />
<p id="title-help">255文字以内で入力してください。</p>

// OK：エラーの属性を外し、説明の id は残す
<input id="title" aria-describedby="title-help" />
<p id="title-help">255文字以内で入力してください。</p>
```

### 送信した後に、フォーカスを送信のボタンに残さない

決まり：`FORM-005`、検査：`review`

送信したときにエラーがあるのに、フォーカスを送信のボタンに残さない。どこを直せばよいかを画面から探すことになり、読み上げではエラーがあることも伝わらない。画面の並びで最初のエラーの入力欄へフォーカスを移す。

```tsx
// NG：エラーを出すだけで、フォーカスはボタンに残る
if (errors.length > 0) {
  setErrors(errors);
  return;
}

// OK：最初のエラーの入力欄へフォーカスを移す
if (errors.length > 0) {
  setErrors(errors);
  document.getElementById(errors[0].id)?.focus();
  return;
}
```

### エラーのまとめを、件数だけにしない

決まり：`FORM-006`、検査：`review`

エラーが2つ以上あるときのまとめを、「入力にエラーがあります。」のような件数や問題だけにしない。どの入力欄を直せばよいかが分からず、離れた入力欄へ移る手段もない。件数と、各入力欄へのリンクを書く。

```tsx
// NG
<Banner variant="danger">入力にエラーがあります。</Banner>

// OK
<Banner variant="danger">
  <p>2件の入力を直してください。</p>
  <ul>
    <li><a href="#title" className="underline" onClick={focusField}>タイトル：タイトルを入力してください。</a></li>
    <li><a href="#share-email" className="underline" onClick={focusField}>共有する相手のメールアドレス：メールアドレスの形で入力してください。</a></li>
  </ul>
</Banner>
```

### 変更がないのに、離れるときに確認しない

決まり：`FORM-007`、検査：`review`

保存していない変更がないのに、画面を離れるときに確認しない。`beforeunload` をいつも登録しない。変更がなくても確認が出て、利用者は読まずに押すようになる。保存していない変更がある間だけ確認する。

```tsx
// NG：フォームを開いている間、いつも確認が出る
useEffect(() => {
  const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
  window.addEventListener("beforeunload", onBeforeUnload);
  return () => window.removeEventListener("beforeunload", onBeforeUnload);
}, []);

// OK：保存していない変更がある間だけ登録する
useEffect(() => {
  if (!dirty) return;
  const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
  window.addEventListener("beforeunload", onBeforeUnload);
  return () => window.removeEventListener("beforeunload", onBeforeUnload);
}, [dirty]);
```

### 保存していない変更を、確認なしで捨てない

決まり：`FORM-008`、検査：`review`

保存していない変更があるまま、アプリの中のリンクで別の画面へ移るときに、確認なしで移らない。入力した内容が、何も言われずに消える。確認のダイアログで、変更を破棄するかを選ばせる。

```tsx
// NG：押すとすぐに移り、入力が消える
<a href="/documents">ドキュメントの一覧に戻る</a>

// OK：変更があれば、移る前に確認する
<a
  href="/documents"
  onClick={event => {
    if (!dirty) return;
    event.preventDefault();
    setLeaveTo("/documents");
  }}
>
  ドキュメントの一覧に戻る
</a>
<ConfirmDialog
  open={leaveTo !== null}
  onClose={() => setLeaveTo(null)}
  title="保存していない変更を破棄しますか？"
  description="移動すると、入力した内容は元に戻せません。"
  confirmLabel="変更を破棄する"
  confirmVariant="danger"
  onConfirm={() => navigate(leaveTo)}
/>
```

### 前の手順に戻ったときに、入力を消さない

決まり：`FORM-009`、検査：`review`

手順に分けたフォームで、前の手順に戻ったときや、もう一度進んだときに、入力した内容を消さない。戻って1か所を直すだけのつもりが、入力し直すことになる。手順をまたいで、値を1つのフォームとして持つ。

```tsx
// NG：手順ごとに値を持ち、手順を移ると作り直される
{step === 1 && <StepTarget />}
{step === 2 && <StepScope />}

// OK：値はフォームの側で持ち、各手順に渡す
{step === 1 && <StepTarget values={values} onChange={setValues} />}
{step === 2 && <StepScope values={values} onChange={setValues} />}
```

### 今の手順と、手順の数を隠さない

決まり：`FORM-010`、検査：`review`

手順に分けたフォームで、今どの手順にいるかと、全部で何手順あるかを隠さない。あとどれだけ続くかが分からず、途中でやめる。手順の名前を並べて今の手順を示し、見出しにも書く。

```tsx
// NG
<h2>共有の範囲</h2>

// OK
<ol aria-label="手順">
  <li>共有する相手</li>
  <li aria-current="step">共有の範囲</li>
  <li>確認</li>
</ol>
<h2 tabIndex={-1}>手順2/3：共有の範囲</h2>
```

### 送信中に、2回目の送信を受け付けない

決まり：`FORM-011`、検査：`review`

送信中に、もう一度の送信を受け付けない。同じ内容が2回保存されたり、2通の招待が送られたりする。ボタンを押せなくし、Enterキーでの送信に備えて、送信の処理の側でも止める。

```tsx
// NG：送信中も押せて、処理の側でも止めない
const submit = async () => {
  await share(values);
};
<Button type="submit">ドキュメントを共有する</Button>

// OK
const submit = async () => {
  if (submitting) return;
  setSubmitting(true);
  try {
    await share(values);
  } finally {
    setSubmitting(false);
  }
};
<Button type="submit" variant="primary" pending={submitting} pendingLabel="共有中">
  ドキュメントを共有する
</Button>
```

### 入力例を初期値として入れない

決まり：`FORM-012`、検査：`review`

入力例を、入力欄の値として初めから入れない。消してから入力する手間が増え、消し忘れた例がそのまま送信される。入力例はプレースホルダに書き、初期値は、多くの人がそのまま使う値のときだけ入れる。

```tsx
// NG
<Input defaultValue="週次の定例の議事録" />

// OK
<Input placeholder="週次の定例の議事録" />
<select id="share-role" defaultValue="viewer">…</select>
```
