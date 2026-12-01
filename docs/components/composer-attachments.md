# コンポーザーの添付ファイル

AIやチャットに送る文章の入力欄（コンポーザー）に添付したファイルや画像は、`ComposerAttachments` で、入力欄の上にチップ（[チップ](./chip.md)）で並べる。各チップの外すボタンで、添付を外せる。ファイルを選ぶ操作は持たない。選ぶ操作は、ファイルアップロードの部品やコンポーザーの添付のボタンが受け持つ。

部品はファイルを持たない。添付の一覧（`items`）を使う側が持ち、外すボタンを押したときに `onRemove` で添付の `id` を受け取って、一覧から消す。アップロードしている添付も外せる。外したときにアップロードを止めるのは使う側である。

チップには、ファイルの名前だけを出す。画像も、小さな見本（サムネイル）は出さない。チップの高さ（32px）に収まる見本では、中身を見分けられない。見本を名前の文字とそろえて置くには、チップの見た目を変えることになる。

一覧は `ul` で、既定の名前は「添付ファイル」にする。`aria-label` で変えられる。添付が0件のときは、何も描かない。チップの間は `gap-2` で離す。アップロード中かエラーの添付は、1行を使い、チップの下に状態を書く。隣の添付のチップの横に状態の文字が並ぶと、別の添付の状態に見えるためである（COMPONENTS-081）。チップの名前が幅に収まらないときは、末尾を省く（`…`）。外すボタンの名前には、省かない名前を書く（「「報告書.pdf」の添付を外す」）。

## アップロード中とエラー

各添付の状態は、チップの下に文字で書く。チップの色や印だけで示さない（COMPONENTS-071）。

| 状態 | 示し方 |
| --- | --- |
| アップロード中で、割合が分からない | `Spinner` と「アップロード中」 |
| アップロード中で、割合が分かる（`progress` を渡す） | チップの幅の `Progress` の棒。棒の名前は「「報告書.pdf」をアップロード中」 |
| エラー（`error` を渡す） | アイコンと、`error` の文言を `text-danger-text` で書く。アイコンの枠と文との間は、入力のエラー（[FieldError](./field.md)）と同じにする（幅20pxの枠に入れて左に寄せ、`gap-2`）。アップロード中の表示より優先する |

エラーの文言には、次に取れる行動を書く（「アップロードできませんでした。時間をおいてもう一度添付してください。」。[writing/error-and-empty.md](../writing/error-and-empty.md) の「エラーと空の状態」）。

状態の領域は、添付ごとに、状態がないときも `aria-live="polite"` で置いておく。後から出たエラーを、フォーカスを動かさずに読み上げる。読み上げでは、どの添付のエラーかが分かるように、見えない文字で名前を先に読む（「「報告書.pdf」：アップロードできませんでした。…」）。

## 外した後のフォーカス

外した後のフォーカスは、部品が移す。使う側が一覧から消した後に、同じ位置の添付の外すボタンへ、末尾を外したときは1つ前の添付の外すボタンへ移す。1件もなくなったら、`emptyFocusRef` の要素へ移す。`emptyFocusRef` には、コンポーザーの入力欄を渡す（COMPONENTS-072、[a11y.md](../a11y.md) の A11Y-006）。

`onRemove` を受けても一覧から消さなかったとき（確かめて取りやめたなど）は、フォーカスを動かさない。

| props | 値 | 決まり |
| --- | --- | --- |
| `items` | `ComposerAttachment[]` | 添付の一覧。各件は `id`（一覧の中で重ならない値）、`name`（ファイルの名前）、`uploading`、`progress`（0〜100）、`error` を持つ。0件のときは何も描かない |
| `onRemove` | `(id: string) => void` | 外すボタンを押したときに、その添付の `id` で呼ぶ。一覧から消すのは使う側 |
| `emptyFocusRef` | `RefObject<HTMLElement>` | 最後の1件を外した後に、フォーカスを移す先。コンポーザーの入力欄を渡す。`Composer` と `Textarea` は `ref` で入力欄を渡せるので、同じ `ref` を渡す |
| `aria-label` | 文字列 | 一覧の名前。省いたときは「添付ファイル」 |
| `className` | 余白と幅のクラス | 外側の配置だけに使う |

`id` のような `ul` の標準の属性は、そのまま受け取る。

```tsx
const inputRef = useRef<HTMLTextAreaElement>(null);

<ComposerAttachments
  items={[
    { id: "1", name: "報告書.pdf" },
    { id: "2", name: "会議の録画.mp4", uploading: true, progress: 40 },
    { id: "3", name: "IMG_2034.png", error: "アップロードできませんでした。時間をおいてもう一度添付してください。" },
  ]}
  onRemove={id => setItems(items => items.filter(item => item.id !== id))}
  emptyFocusRef={inputRef}
/>
<Textarea ref={inputRef} aria-label="メッセージ" />
```

## 禁止事項

### 添付の状態を、チップの色や印だけで示さない

決まり：`COMPONENTS-071`、検査：`review`

アップロード中やエラーを、チップの枠の色や、名前の横の印だけで示さない。色の見分けにくい利用者や読み上げの利用者に、どの添付が送れていないかが伝わらない。状態は、チップの下に文字で書く。部品の `uploading`、`progress`、`error` で渡す。

```tsx
// NG：エラーを赤い枠だけで示す
<Chip className="border-danger-icon" onRemove={remove} removeLabel="「報告書.pdf」の添付を外す">報告書.pdf</Chip>

// OK
<ComposerAttachments
  items={[{ id: "1", name: "報告書.pdf", error: "アップロードできませんでした。時間をおいてもう一度添付してください。" }]}
  onRemove={remove}
  emptyFocusRef={inputRef}
/>
```

### 最後の添付を外した後に、フォーカスを失わせない

決まり：`COMPONENTS-072`、検査：`review`

`emptyFocusRef` に、まだ描いていない要素や、フォーカスできない要素（`div` など）を渡さない。最後の1件を外すと一覧ごと消えるため、フォーカスがページの先頭に戻り、入力を続けられない。コンポーザーの入力欄を渡す。

```tsx
// NG：フォーカスできない枠を渡す
<div ref={composerRef}>
  <ComposerAttachments items={items} onRemove={remove} emptyFocusRef={composerRef} />
  <textarea aria-label="メッセージ" />
</div>

// OK
<ComposerAttachments items={items} onRemove={remove} emptyFocusRef={inputRef} />
<textarea ref={inputRef} aria-label="メッセージ" />
```

### 添付ごとの状態と、送信全体の知らせを同じ塊に並べない

決まり：`COMPONENTS-081`、検査：`review`

「この添付がアップロード中、この添付がエラー」という添付ごとの状態と、「アップロードが終わってから送信してください」のような送信全体の知らせは、意味が違う。同じ入力欄の上に、同じ間隔と同じ赤い文字で続けて並べない。1つの塊に見え、どの添付の話か、送信のどの操作の話かが分からなくなる。添付ごとの状態は、その添付のチップの下（`ComposerAttachments` の中）に置く。送信全体の知らせは、`Composer` の `notice` に置く。`notice` は入力欄のすぐ上に出て、添付の一覧からは16px離れる。

```tsx
// NG：添付ごとのエラーと送信全体の知らせを、同じ入力欄の上に続けて置く
<Composer
  above={<>
    <ComposerAttachments items={items} … />
    <p className="text-danger-text">アップロードが終わってから送信してください。</p>
  </>}
  …
/>

// OK
<Composer
  above={<ComposerAttachments items={items} … />}
  notice={<p className="mb-2 text-danger-text">アップロードが終わってから送信してください。</p>}
  …
/>
```
