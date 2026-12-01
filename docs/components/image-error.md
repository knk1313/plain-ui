# 画像の生成のエラー

画像の生成のエラーは、AIに頼んだ画像を生成できなかったときに、生成中の[画像ローダー](./image-loader.md)（`ImageLoader`）と同じ場所に、同じ大きさで置く表示である。`ImageError` で置く。生成した後の画像と同じ大きさの[スケルトン](./skeleton.md)の面の上に、失敗した旨と理由の文と、「もう一度生成する」のボタンを重ねる。

[エラーの状態](./error-state.md)（`ErrorState`）では足りない。`ErrorState` は取得の失敗を示し、大きさを持たず、ボタンは「もう一度読み込む」である。画像の生成は、並べて生成した中の1枚だけが失敗することがある。失敗した場所を生成中と同じ大きさで残し、ほかの画像の並びを崩さず、その1枚だけを生成し直せるようにする（COMPONENTS-128）。

`ImageLoader` の状態の1つとはせず、別の部品にする。`ImageLoader` は `role="progressbar"` で進み具合を伝える部品で、失敗した後に進み具合の棒を残すと、読み上げでは生成中と伝わる（COMPONENTS-129）。また、失敗には「もう一度生成する」の操作が必ず要る。別の部品にすると、`onRetry` を省けない props にできる。生成中、失敗、生成した後の画像を、同じ場所で置き換える形になる。

```tsx
{image ? (
  <img src={image.url} alt={image.alt} className="aspect-square w-64 rounded-sm" />
) : error ? (
  <ImageError message={error} onRetry={retry} className="aspect-square w-64" />
) : (
  <ImageLoader progress={progress} className="aspect-square w-64" />
)}
```

失敗は、色だけで示さない。危険の色のアイコン（`CircleAlertIcon`）に、「画像を生成できませんでした」の文を添える。アイコンと文の並べ方は、[入力欄のエラー](./field.md)（`FieldError`）と[バナー](./banner.md)と同じである（アイコンを文の1行目の中央に揃える）。

失敗した旨と理由は `role="alert"` の領域に入れ、出したときに1回だけ読ませる。「もう一度生成する」のボタンは領域の外に置き、並べて生成した画像がいくつも失敗したときに、ボタンの名前まで何度も読ませない。ボタンは、失敗した旨の文を `aria-describedby` で指す。並べたボタンが同じ名前でも、どの画像のやり直しかが伝わる。

理由（`message`）は、使う側が書く。何が起きたかと、次に取れる行動を書く（[エラーと空の状態](../writing/error-and-empty.md)の WRITING-005）。同じ指示で生成し直しても直らない理由（指示に生成できない内容が含まれていた、など）のときは、「もう一度生成する」で直るように見せない。フォームの入力欄のエラーとして、指示の書き直しを促す。

「もう一度生成する」を押すと、使う側が `ImageError` を `ImageLoader` に置き換える。押したボタンが消えるので、フォーカスは使う側が移す（[a11y.md](../a11y.md) の A11Y-006）。見本の画面（`playground/screens/`）では、生成した画像の一覧の見出しへ移す。

幅が狭く、文が面に収まらないときは、面が文に合わせて縦に伸びる（文を切らない）。`ImageError` には高さ（`h-*`、`min-h-*`）を付けない。付けると伸びずに、文が面からはみ出す。

| props | 値 | 決まり |
| --- | --- | --- |
| `message` | 文字列 | 必須。失敗した理由と、どうすればよいか |
| `onRetry` | 関数 | 必須。「もう一度生成する」のボタンを押したときに呼ぶ。同じ指示で生成し直す |
| `label` | 文字列 | 失敗した旨の文言。省いたときは「画像を生成できませんでした」。並べて生成するときは「2枚目の画像を生成できませんでした」のように、`ImageLoader` の `label` と同じく見分けられる文言にする |
| `className` | 大きさと外側の配置のクラス | 生成する画像と同じ大きさ（`aspect-square w-64` など）を渡す。`ImageLoader` と同じ値にする |

## 禁止事項

### 生成に失敗した画像の場所を、黙って消さない

決まり：`COMPONENTS-128`、検査：`review`

生成に失敗した画像の場所を、並びから消して、トーストだけで知らせない。どの画像が失敗したかが並びから分からず、並びの位置もずれる。トーストは数秒で消え、生成し直す手段も残らない。失敗した場所に、同じ大きさの `ImageError` を置く。

```tsx
// NG
setJobs(jobs.filter(job => job.id !== failed.id));
toast("画像を生成できませんでした");

// OK
{job.error ? (
  <ImageError message={job.error} onRetry={() => retry(job.id)} className="aspect-square w-full" />
) : (
  <ImageLoader progress={job.progress} className="aspect-square w-full" />
)}
```

### 失敗を、画像ローダーの文言を変えて示さない

決まり：`COMPONENTS-129`、検査：`review`

失敗したときに、`ImageLoader` の `label` を「生成できませんでした」に変えて、そのまま置かない。進み具合の棒が残り、読み上げでは生成中の進み具合（`role="progressbar"`）として伝わる。生成し直す手段もない。`ImageError` に置き換える。

```tsx
// NG
<ImageLoader progress={progress} label={failed ? "画像を生成できませんでした" : undefined} className="aspect-square w-64" />

// OK
{failed ? (
  <ImageError message={reason} onRetry={retry} className="aspect-square w-64" />
) : (
  <ImageLoader progress={progress} className="aspect-square w-64" />
)}
```
