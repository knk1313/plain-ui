# ラベル、エラー、補足の説明

入力欄のラベル、エラー、補足の説明は、`Field` で入力欄と組にする。`Field` は、ラベル、入力欄、エラー、補足の説明の順に縦に並べ、ラベルを `htmlFor` で、エラーと補足の説明を `aria-describedby` で入力欄に結び付ける。入力欄は `children` に1つ渡し、`id`、`required`、`aria-invalid`、`aria-describedby` は `Field` が付ける。

| props | 値 | 決まり |
| --- | --- | --- |
| `id` | 文字列 | 入力欄の `id`。エラーの `id` は `<id>-error`、補足の説明の `id` は `<id>-description` になる |
| `label` | 文字列 | ラベルの文字 |
| `required` | `true`、`false` | ラベルの後ろに「（必須）」と書き、入力欄にも `required` を付ける。省いたときは、入力欄に直に付けた値を使う |
| `error` | 文字列 | どう直せばよいかを書いたエラー。渡している間、入力欄の下に出し、入力欄に `aria-invalid` を付けて `aria-describedby` から指す。省くと、どちらも外す。出す時機と消す時機は [form.md](../form.md) に書く |
| `description` | 文字列 | 入力の形式や、入れなかったときの挙動のような、ラベルから分からないことを書いた補足の説明。エラーの下に出し、`aria-describedby` から指す。エラーを消しても残す |
| `className` | 余白と幅のクラス | 外側の配置だけに使う |

入力欄に直に付けた `aria-describedby` は残し、その後ろにエラーと補足の説明の `id` を足す。

エラーの文言は、`FieldError` が描く。色だけでなくアイコンでも示す。アイコンは幅20px（`w-5`）、高さ1行（`h-lh`）の枠に入れて左に寄せ、文との間を `gap-2` 空ける。チェックボックスの箱と同じ幅なので、チェックボックスの下に出したときも、文の書き出しがラベルの書き出しに揃う。この並べ方は、[バナー](./banner.md)、[コンポーザーの添付ファイル](./composer-attachments.md)のエラーと共通にしてある（`lib/icon-message.tsx`）。`FieldError` の外側は `aria-live="polite"` の領域で、エラーがないときも空のまま置いておく。入力欄から離れたときや入力中に出た・変わった・消えたエラーを、控えめに読み上げる。囲んでいる `form` を送信したときは、次に入力するまで読み上げを止め、エラーのまとめ（`role="alert"`）と二重にしない（[form/error-announcement.md](../form/error-announcement.md) の「エラーと読み上げ」）。

| props（`FieldError`） | 値 | 決まり |
| --- | --- | --- |
| `id` | 文字列 | エラーの文言に付く `id`。入力欄の `aria-describedby` から指す |
| `children` | 文字列 | エラーの文言。ないときは省き、空の読み上げの領域だけを出す |
| `className` | 余白と幅のクラス | 外側の読み上げの領域に付く。空の領域に高さを出さないよう、余白を付けるときは、中の文言に付く `*:mt-2` のように渡す |

`Field` を使えない入力欄（`Checkbox` など）では、`FieldError` を直に置く。`error &&` で出し分けず、いつも置いて `children` だけを替える。出し分けると、読み上げの領域が文言と一緒に後から入り、読み上げられないことがある。

```tsx
<Field id="folder-name" label="フォルダ名" required error={error} description="255文字以内で入力してください。">
  <Input
    value={name}
    onChange={e => {
      setName(e.target.value);
      // エラーが出ている間だけ、入力中にも確かめ直す（form.md）
      if (error) setError(validateName(e.target.value));
    }}
    onBlur={() => setError(validateName(name))}
  />
</Field>
```

## 禁止事項

### 入力欄をプレースホルダだけにしない

決まり：`COMPONENTS-004`、検査：`review`

ラベルを付けずに、プレースホルダだけで入力欄の内容を伝えない。ラベルを付けて、入力欄と関連付ける。

```tsx
// NG
<input placeholder="タイトル" />

// OK
<label htmlFor="title">タイトル</label>
<input id="title" placeholder="週次の定例の議事録" />
```

### 入力のエラーを入力欄から離さない

決まり：`COMPONENTS-005`、検査：`review`

入力のエラーを、画面の上やトーストだけに出さない。その入力欄のすぐ下に出し、入力欄と関連付ける。`aria-invalid` と `aria-describedby` を付ける時機と外す時機は、[form.md](../form.md) に書く。

```tsx
// NG
<Toast>入力にエラーがあります。</Toast>

// OK
<input id="title" aria-invalid="true" aria-describedby="title-error" />
<p id="title-error" className="text-danger-text">タイトルを入力してください。</p>
```

### 必須の項目を記号だけで示さない

決まり：`COMPONENTS-017`、検査：`review`

必須の項目を、`*` のような記号だけで示さない。ラベルの後ろに「（必須）」と書く。

```tsx
// NG
<label htmlFor="title">タイトル*</label>

// OK
<label htmlFor="title">タイトル<span className="text-muted-foreground">（必須）</span></label>
```
