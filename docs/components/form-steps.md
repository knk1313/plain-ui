# 手順の表示

フォームを手順（ステップ）に分けるときは、`FormSteps` で手順の名前と今の手順を示し、その中に今の手順の入力欄とボタンを置く（[form/long-forms.md](../form/long-forms.md) の「手順に分ける」）。初めて作るときに一度だけ通る流れで、前の手順の答えで後で聞くことが変わるときに使う。迷ったら、見出しで区切る形（[フォームのまとまり](./form-section.md)の `FormSection`）にする。

`FormSteps` が持つのは、見た目とフォーカスだけである。

| `FormSteps` が持つ | 使う側が持つ |
| --- | --- |
| 手順の名前の一覧（`<ol aria-label="手順">`） | 入力の値（手順をまたいで1つのフォームとして持つ。FORM-009） |
| 今の手順の示し方（`aria-current="step"`、文字の太さ、番号の塗り、「（今の手順）」の文字） | 今の手順（`current`）と、次の手順へ進むかどうか |
| 今の手順の見出し（「手順2/3：共有の範囲」） | 手順ごとの確かめ方と、エラーのときのフォーカス（[form/submit-errors.md](../form/submit-errors.md)） |
| 手順を移ったときに、新しい手順の見出しへフォーカスを移す | 「次の手順へ進む」「前の手順に戻る」と送信のボタン |

- 手順の名前は、番号を付けて横に並べ、狭い幅では折り返す。今の手順は、番号を `primary` で塗り、名前を `font-medium` と `text-foreground` にし、名前の後ろに「（今の手順）」と `text-muted-foreground` で書く。ほかの手順は、番号を枠線だけにし、名前を `text-muted-foreground` にする
- 今の手順は、色だけで示さない。`aria-current="step"`、文字の太さ、一覧の中の「（今の手順）」の文字、見出しの「手順2/3」の文字でも示す（COMPONENTS-048）。見出しはフォームの上にあり、一覧から離れているので、一覧だけを見ても今の手順が文字で分かるようにする。「（今の手順）」は、読み上げでは `aria-current="step"` が「現在の手順」と伝えるので、`aria-hidden="true"` で重ねて読ませない
- 済んだ手順と、まだの手順は見分けない。済んだかどうか（入力が正しいか）は使う側が持つためである
- 手順の名前は押せない。手順を移るのは、使う側が置く「次の手順へ進む」「前の手順に戻る」のボタンだけにする。名前から飛べると、確かめていない手順を飛び越せる
- 見出しには `tabIndex={-1}` を付ける。`current` が変わったら、見出しへフォーカスを移す（FORM-016）。最初に描いたときは移さない。Tabキーでは止まらないので、フォーカスの輪は描かない

| props | 値 | 決まり |
| --- | --- | --- |
| `steps` | 文字列の配列 | 手順の名前を、通る順に並べる。2つ以上渡す |
| `current` | 数 | 今の手順。`steps` の中の位置で、0から数える。範囲の外の値は、最初か最後の手順に寄せる |
| `level` | `2`、`3` | 今の手順の見出しの階層。省いたときは `2`。ダイアログ（タイトルが `h2`）の中に置くなら `3` にする |
| `children` | 部品 | 今の手順の入力欄と、進む・戻る・送信のボタン |
| `className` | 余白と幅のクラス | 外側の配置だけに使う |

```tsx
const steps = ["共有する相手", "共有の範囲", "確認"];
const [step, setStep] = useState(0);
// 値は、手順をまたいでフォームの側で持つ
const [values, setValues] = useState(initialValues);

<form noValidate onSubmit={next}>
  <FormSteps steps={steps} current={step}>
    {step === 0 && <StepTarget values={values} onChange={setValues} />}
    {step === 1 && <StepScope values={values} onChange={setValues} />}
    {step === 2 && <StepConfirm values={values} />}
    <div className="flex gap-2">
      {step > 0 && <Button onClick={() => setStep(step - 1)}>前の手順に戻る</Button>}
      {step < steps.length - 1
        ? <Button type="submit" variant="primary">次の手順へ進む</Button>
        : <Button type="submit" variant="primary">ドキュメントを共有する</Button>}
    </div>
  </FormSteps>
</form>
```

## 禁止事項

### 今の手順を色だけで示さない

決まり：`COMPONENTS-048`、検査：`review`

手順の名前の一覧で、今の手順を、文字や番号の色だけで示さない。色の見分けにくい人と、読み上げで使う人に、今どの手順にいるかが伝わらない。`aria-current="step"` を付け、文字の太さ、一覧の中の「（今の手順）」の文字、見出しの「手順2/3」の文字でも示す。`FormSteps` はこの形で描くので、手順の表示を画面の側で組まない。

```tsx
// NG
<li className={i === step ? "text-primary" : "text-muted-foreground"}>{name}</li>

// OK
<FormSteps steps={steps} current={step}>…</FormSteps>
```
