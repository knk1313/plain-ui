# トークン入力

メールアドレスやタグのような、複数の値を1つの項目に入れるときは、`TokenInput` で置く。共有する相手のメールアドレスや、ドキュメントに付けるタグに使う。`TokenInput` は、入力欄の枠の中に、入れた値を [タググループ](./tag-group.md#タググループ)（`TagGroup`）のチップで並べ、その下に入力欄を置く。チップの移動、外す操作、外した後のフォーカスは `TagGroup` に任せる。

入れた値は使う側で持ち、`value` に渡す。値を入れたとき、外したときに、`TokenInput` が新しい値の並びで `onChange` を呼ぶ。入力中の文字（値になる前の文字）は、`TokenInput` の中に持つ。

| 操作 | 振る舞い |
| --- | --- |
| Enter キー | 入力中の文字を値にする。フォームは送信しない。入力欄が空のときは、ネイティブのまま送信する |
| 読点（`、`）、カンマ（`,`、`，`） | 区切りの文字より前を値にし、後ろの文字は入力欄に残す。かな漢字の変換中は区切らず、確定したときに区切る（[a11y.md](../a11y.md#かな漢字の変換中のキーを部品の操作に使わない) の A11Y-016） |
| 貼り付け | 区切りの文字、改行、タブを含むときは、分けてすべて値にする。含まないときは、ネイティブのまま貼り付ける |
| 入力欄から離れる | 入力中の文字を値にする。送信したときに、入れたつもりの値が落ちないようにする |
| 空の入力欄の Backspace キー | 直前の値を外す。フォーカスは入力欄に残す |
| 空の入力欄の左矢印キー | 末尾のチップの外すボタンへ移る。文字があるときは、カーソルの移動に使う |
| 末尾のチップの右矢印キー | 入力欄へ戻る |

チップの上での左右の矢印キー、Home、End、Delete キー、Backspace キーは、`TagGroup` の振る舞いのままにする。チップで最後の値を外したときは、入力欄へフォーカスを戻す。同じ値は2つ入れない。もう入っている値を入れたときは、入力欄を空にするだけにする。

値を入れたこと、外したことは、見えない `role="status"` の領域で読み上げる（「「name@example.com」を入れました」「「name@example.com」を外しました」。[a11y.md](../a11y.md) の A11Y-011）。入力欄のフォーカスは動かないため、チップが増えた・減ったことは、読み上げでしか伝わらない。

## 確かめ方とエラー

値の確かめ（メールアドレスの形など）は、使う側から `validate` に関数で渡す。`TokenInput` は、値にする前に1つずつ確かめ、通らない値を入力欄に残して、最初のエラーを `onErrorChange` で知らせる。受け取ったエラーは、[ラベル、エラー、補足の説明](./field.md)（`Field`）の `error` に渡す。`Field` が入力欄に `aria-invalid` と `aria-describedby` を付け、`FieldError` が入力欄の下に出す。

確かめる時機は、[form/validation-timing.md](../form/validation-timing.md) と [form/clearing-errors.md](../form/clearing-errors.md) に従う。値にするとき（Enter キー、区切りの文字、貼り付け、入力欄から離れたとき）に確かめる。エラーが出ている間だけ、入力中にも確かめ直し、直ったらすぐに消す。値を1つ以上入れなければならないような、並び全体の確かめは、使う側で送信したときに行う。

`Field` の `required` は、値が1つもない間だけ、入力欄のネイティブの `required` にする。値があるときに、空の入力欄で送信を止めないためである。`aria-required` は、いつも付ける。

区切り方は、`Field` の `description` に書く（COMPONENTS-074）。

| props | 値 | 決まり |
| --- | --- | --- |
| `value` | 文字列の配列 | 入れた値。並べた順にチップを出す |
| `onChange` | `(values: string[]) => void` | 値を入れたとき、外したときに、新しい値の並びで呼ぶ |
| `listLabel` | 文字列 | チップの並びの名前（「入れたメールアドレス」）。`TagGroup` の `aria-label` になる |
| `removeLabel` | `(value: string) => string` | 外すボタンの名前。何を外すかを含める（`` value => `「${value}」を外す` ``） |
| `validate` | `(text: string) => string \| undefined` | 1つの値を確かめる。どう直せばよいかを書いたエラーを返し、問題がなければ `undefined` を返す。省くと確かめない |
| `onErrorChange` | `(error: string \| undefined) => void` | エラーが出た・変わった・消えたときに呼ぶ。`Field` の `error` に渡す。`validate` を渡すときは必ず渡す（型で求める） |
| `type` | `text`、`email` | 入力欄の種類。メールアドレスなら `email` にする（[入力欄](./input.md) の COMPONENTS-019）。省いたときは `text` |
| `disabled`、`readOnly` | `true`、`false` | 入力欄を押せなく（書き換えられなく）し、チップの外すボタンを出さない |
| `className` | 余白と幅のクラス | 外側の配置だけに使う |

`placeholder`、`autoComplete`、`inputMode` のような `input` の標準の属性は、入力欄にそのまま渡す。`name` は受け取らない。入力欄の文字は値になる前の文字で、ネイティブのフォームで送っても入れた値にならないためである。

```tsx
const [emails, setEmails] = useState<string[]>([]);
const [error, setError] = useState<string>();

<Field id="share-to" label="共有する相手" required error={error} description="メールアドレスを入れ、Enter キーか読点、カンマで区切ります。">
  <TokenInput
    type="email"
    autoComplete="email"
    value={emails}
    onChange={setEmails}
    listLabel="入れたメールアドレス"
    removeLabel={value => `「${value}」を外す`}
    validate={text => (isEmail(text) ? undefined : "メールアドレスの形で入力してください（例：name@example.com）。")}
    onErrorChange={setError}
  />
</Field>
```

## トークン入力の作り方

`TagGroup` とネイティブの `<input>` を、入力欄の枠の中に縦に並べて作る。WAI-ARIAの `combobox` や `listbox` にはしない。候補から選ぶ部品ではないためである。候補から選んで入れるときは、[コンボボックス](./combobox.md)を使う。

| 分け方 | 内容 |
| --- | --- |
| ネイティブに任せる | 入力欄の文字の編集とカーソルの移動、ラベルとの結び付き（`Field` の `htmlFor`）、値が1つもないときの `required` |
| `TagGroup` に任せる | チップの並びと数の読み上げ、チップの間の矢印キーでの移動、Delete キーと Backspace キーで外すこと、外した後のフォーカスの移し先 |
| 自作する | Enter キーと区切りの文字で値にすること、貼り付けを分けること、離れたときに値にすること、空の入力欄の Backspace キーと左矢印キー、末尾のチップの右矢印キーで入力欄へ戻ること、入れた・外したことの読み上げ |
| 作らない | 候補を出すこと、チップの文字を直すこと（外して入れ直す）、並べ替え、値の数の上限 |

枠の見た目は、[入力欄](./input.md)（`Input`）にそろえる。角は `rounded-md`、枠線は `border-input`、高さは値がないときに44px、エラーのときの枠線は `border-danger-icon` にする。フォーカスの輪は、入力欄にフォーカスがあるときだけ枠に描く。チップにフォーカスがあるときは、チップの外すボタンが自分の輪を描く。

### 入力欄とチップを同じ行に混ぜない

チップは入力欄の上の行に並べ、入力欄はいつもその下の行に、枠の幅いっぱいに置く。チップの後ろに入力欄を続けて、同じ折り返しの中に混ぜる形にはしない。

- 混ぜると、入力欄の幅が、最後のチップの後ろに残った幅になる。長いメールアドレスを入れると、文字が数文字しか見えなくなるか、値を入れるたびに入力欄が次の行へ跳ぶ
- 混ぜるには、`TagGroup` の `<ul>` を `display: contents` にするか、入力欄を `<ul>` の中に入れることになる。`display: contents` は、ブラウザによって並びの役割（`list`）を読み上げから落とす。入力欄を `<ul>` に入れると、リストの項目の数に入力欄が数えられ、`TagGroup` の矢印キーの移動の中に入力欄が混ざる
- 分けておくと、DOMの順（チップ、入力欄）と見た目の順がそろい、Tabキーの順（チップの1つ、入力欄）もそのままになる

値がないときは、チップの行を出さず、`Input` と同じ高さにする。

### 空の入力欄の左矢印キーで、末尾のチップへ移る

入力欄が空のときだけ、左矢印キーで末尾のチップの外すボタンへ移る。文字があるときは、ネイティブのカーソルの移動に任せる。

- 空の入力欄の Backspace キーが直前の値を外すので、左矢印キーも直前の値へ向かうとそろう。外す前に、どの値かを確かめてから外せる
- Shift+Tab キーで戻ると、`TagGroup` の roving tabindex で、最後にフォーカスを受けたチップ（はじめは先頭のチップ）に止まる。末尾の値へは、左矢印キーのほうが近い
- `TagGroup` は端で回らず、末尾のチップの右矢印キーを使う側へ渡す（[タググループの作り方](./tag-group.md#タググループの作り方)）。左矢印キーで入り、右矢印キーで戻る形で、行き来がそろう

文字があるときに、カーソルが先頭にあっても移らない。文字を残したままチップへ移ると、入力欄から離れたことになり、文字が値になる。

## 禁止事項

### 複数の値を、1つの文字列の入力欄に並べて受け取らない

決まり：`COMPONENTS-073`、検査：`review`

メールアドレスやタグのような複数の値を、`Input` にカンマで並べて書かせ、送信したときに分けて受け取らない。どの値が間違っているかがエラーから分からず、入れた値の数も見えない。`TokenInput` で、1つずつ値にして確かめる。

```tsx
// NG：送信したときに分けるので、どの値のエラーかが分からない
<Field id="share-to" label="共有する相手" description="カンマで区切って入力してください。" error={error}>
  <Input type="text" value={text} onChange={e => setText(e.target.value)} />
</Field>

// OK
<Field id="share-to" label="共有する相手" description="メールアドレスを入れ、Enter キーか読点、カンマで区切ります。" error={error}>
  <TokenInput type="email" value={emails} onChange={setEmails} listLabel="入れたメールアドレス" removeLabel={value => `「${value}」を外す`} validate={validateEmail} onErrorChange={setError} />
</Field>
```

### 区切り方を書かずに置かない

決まり：`COMPONENTS-074`、検査：`review`

`TokenInput` を、区切り方（Enter キーと読点、カンマ）を書かずに置かない。見た目は1つの入力欄なので、続けて書けば1つの値になると思い、2つ目の値を空白で区切って入れる。区切り方は `Field` の `description` に書き、入力欄の `aria-describedby` から読み上げでも伝える。プレースホルダには書かない（[form/placeholder.md](../form/placeholder.md)）。

```tsx
// NG：区切り方が分からない
<Field id="tags" label="タグ">
  <TokenInput value={tags} onChange={setTags} listLabel="付けたタグ" removeLabel={value => `「${value}」のタグを外す`} />
</Field>

// NG：プレースホルダは、書き始めると消える
<TokenInput placeholder="Enter キーか読点で区切る" … />

// OK
<Field id="tags" label="タグ" description="Enter キーか読点で区切ります。">
  <TokenInput value={tags} onChange={setTags} listLabel="付けたタグ" removeLabel={value => `「${value}」のタグを外す`} />
</Field>
```
