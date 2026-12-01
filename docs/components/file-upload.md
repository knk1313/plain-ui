# ファイルアップロード

ファイルを添付する項目は、`FileUpload` で置く。「ファイルを選択する」のボタンを必ず置き、ドラッグして落とす操作は、その上に足す。ドラッグできない人（キーボード、読み上げ、指で操る端末）も、ボタンから同じことができる（[a11y.md](../a11y.md) の A11Y-003 と同じ考え方）。

項目の名前は、`fieldset` と `legend` で付ける（`RadioGroup` と同じ形）。名前の下に、ボタンとドラッグして落とす場所、エラー、補足の説明、選んだファイルの一覧の順に並べる。エラーと補足の説明は、ボタンの `aria-describedby` から、エラー、補足の説明の順に指す（`Field` と同じ）。

## 選ぶ、落とす

ボタンを押すと、ネイティブの `<input type="file">` のファイルを選ぶ窓を開く。`input` は見えなくし、ボタンから開く。`accept` は `input` にそのまま渡すので、窓の中でも種類が絞られる。

ドラッグして落とす場所は、破線の枠（`border-dashed`、`rounded-lg`）で示し、ボタンの下に「ここにドラッグしても追加できます。」と書く。ファイルをドラッグしている間は、枠を `border-primary` にし、面を `bg-secondary` にする。選んだ文字のような、ファイルではないもののドラッグには反応しない。指で操る端末（`pointer: coarse`）ではドラッグして落とせないので、枠と案内を出さず、ボタンだけを見せる。

## 種類、大きさ、数

`accept`、`maxSize`、`maxFiles` を渡すと、窓で選んだファイルも、落としたファイルも、同じ条件で確かめる。窓の中の種類の絞り込みは利用者が外せるので、選んだ後にも確かめる。条件に合わないファイルは足さず、エラーを出す。

| 合わない条件 | エラーの文言 |
| --- | --- |
| 種類 | 「打ち合わせの録画.mov」は追加できませんでした。PDFかPNGのファイルを選択してください。 |
| 大きさ | 「スキャンした契約書.pdf」は追加できませんでした。10 MB以下のファイルを選択してください。 |
| 数（まだ選べる） | ファイルは5個まで添付できます。あと2個まで選択してください。 |
| 数（もう選べない） | ファイルは5個まで添付できます。追加するには、選んだファイルを取り消してください。 |

同じ条件に合わないファイルが2個以上あるときは、「「打ち合わせの録画.mov」ほか2個は」のように、1個目の名前と残りの数で書く。かぎ括弧を1つの文言で1組までにするためである（[writing.md](../writing.md)）。種類と大きさのエラーが同時に出るときは、行を分ける。

数の上限を超えるときは、選んだファイルをまとめて足さない。一部だけを足すと、どれが足されたのかが分からない。`maxFiles` が1のときは、選び直すと入れ替える。

これらのエラーは、足さなかったファイルが使う側に渡らないので、部品の中で持つ。次にファイルを選ぶか落とすか、一覧のファイルを取り消すと消える。

条件は、選ぶ前に分かるように、`description` に書く（COMPONENTS-032）。

## 選んだファイルの一覧

選んだファイルは、ボタンの下に一覧（`ul`、名前は「選んだファイル」）で並べる。1件ごとに、ファイルの名前、大きさ（「1.3 MB」。1,024ごとに単位を上げ、小数は1桁まで）、取り消すボタンを出す。名前が長いときは、末尾を省く（`…`）。取り消すボタンは、アイコンだけのボタン（`Button` の `ghost`、`icon`、44px）にし、名前に何を取り消すかを書く（「「報告書.pdf」の選択を取り消す」）。

取り消した後は、フォーカスを、次の件の取り消すボタンへ、なければ前の件の取り消すボタンへ、どちらもなければ「ファイルを選択する」のボタンへ移す（[a11y.md](../a11y.md) の A11Y-006）。足したことと取り消したことは、見えない `role="status"` の領域で読み上げる（「2個のファイルを追加しました。」「「報告書.pdf」の選択を取り消しました。」）。

## 送る処理と、送っている間

`FileUpload` は送る処理を持たない。選んだファイルの一覧（`value`）は使う側が持ち、足したときと取り消したときに `onChange` で次の一覧を受け取る。送るときは、使う側で `FormData` などに入れる。見えない `input` は、選ぶたびに空に戻すので、フォームの送信には入らない。

送っている間と、送れなかったことは、一覧の各件に使う側から渡す。部品は渡された状態を描くだけで、送り直しや取り消しの処理は、使う側が `onChange` を受けて行う。送っている間に取り消すボタンを押したら、使う側で送るのを止める。

| 各件に渡す値 | 描き方 |
| --- | --- |
| `uploading: true`、`progress` あり | 名前の行の下に、`Progress` の棒と割合を出す（名前は「「報告書.pdf」のアップロード」） |
| `uploading: true`、`progress` なし | 名前の行の下に、スピナーと「アップロード中」を出す（[components/choosing.md](./choosing.md#処理中の示し方の使い分け) の「処理中の示し方の使い分け」） |
| `error` | 名前の行の下に、`FieldError` でエラーを出し、取り消すボタンの `aria-describedby` から指す。`uploading` より優先する |

| props | 値 | 決まり |
| --- | --- | --- |
| `legend` | 文字列 | 項目の名前。「添付ファイル」のような名詞句にする |
| `value` | `FileUploadItem[]` | 選んだファイルの一覧。各件は `id`（部品が付ける）、`file`、`uploading`、`progress`、`error` を持つ |
| `onChange` | `(value: FileUploadItem[]) => void` | 足したときと取り消したときに、次の一覧で呼ぶ |
| `accept` | `input` の `accept` と同じ書き方 | 受け付ける種類（`.pdf,.png`、`image/*`、`application/pdf`）。渡すときは `acceptLabel` も必ず渡す（型で求める） |
| `acceptLabel` | 文字列 | エラーの文言に入れる、種類の言い方（「PDFかPNG」） |
| `maxSize` | 数値（バイト） | 1個のファイルの大きさの上限。エラーには「10 MB」のように書く |
| `maxFiles` | 数値 | ファイルの数の上限。1のときは1個だけ選べ、選び直すと入れ替える。省くと数を制限しない |
| `required` | `true`、`false` | `legend` の後ろに「（必須）」と書く。確かめるのは使う側で、エラーは「ファイルを添付してください。」と書く（[writing.md](../writing.md)） |
| `error` | 文字列 | 使う側が確かめたエラー。確かめる時機と消す時機は [form/validation-timing.md](../form/validation-timing.md) と [form/clearing-errors.md](../form/clearing-errors.md) に従う。ファイルを足したら、`onChange` の中で確かめ直す |
| `description` | 文字列 | 受け付ける種類、大きさ、数を書く補足の説明。`disabled` のときは、押せない理由も書く |
| `disabled` | `true`、`false` | 押せなくする（[押せない状態](#押せない状態)） |
| `className` | 余白と幅のクラス | 外側の `fieldset` に付ける。外側の配置だけに使う |

```tsx
const [files, setFiles] = useState<FileUploadItem[]>([]);

<FileUpload
  legend="添付ファイル"
  required
  value={files}
  onChange={next => {
    setFiles(next);
    // エラーが出ている間は、変えるたびに確かめ直す
    if (error) setError(next.length === 0 ? "ファイルを添付してください。" : undefined);
  }}
  accept=".pdf,.png"
  acceptLabel="PDFかPNG"
  maxSize={10 * 1024 * 1024}
  maxFiles={5}
  description="PDFかPNGのファイルを、1個10 MBまで、5個まで添付できます。"
  error={error}
/>

// 送っている間と、送れなかったことは、各件に渡す
setFiles(files => files.map(item => (item.id === id ? { ...item, uploading: true, progress: 64 } : item)));
setFiles(files =>
  files.map(item =>
    item.id === id ? { ...item, uploading: false, error: "アップロードできませんでした。時間をおいてもう一度アップロードしてください。" } : item,
  ),
);
```

## 押せない状態

`disabled` を渡すと、ファイルを足すことも取り消すこともできなくする。押せない状態の示し方は、[状態](../interaction/states.md)の押せない状態に従う。

- 「ファイルを選択する」のボタンと、一覧の取り消すボタンは、`Button` の `disabled` で押せなくする。`disabled` の属性ではなく `aria-disabled` にするので、フォーカスは止まり、押しても窓を開かず、取り消しもしない
- `fieldset` には `disabled` の属性を付けず、`aria-disabled="true"` を付ける。`fieldset` の `disabled` の属性は、中のボタンをすべてネイティブの押せない状態にし、フォーカスが止まらず、押せない理由も読まれないためである
- ドラッグして落とす場所は、枠と案内を薄くし、カーソルを禁止の形（`cursor-not-allowed`）にする。ファイルをドラッグしても枠の色を変えず、落としても足さない。ブラウザがファイルを開く既定の振る舞いは止め、落とせないことをカーソルで示す（`dropEffect` を `none` にする）
- 押せない理由は、`description` に書く。ボタンの `aria-describedby` から指すので、読み上げでも伝わる。理由を書けないなら、押せるままにする

## 禁止事項

### ドラッグして落とす操作だけにしない

決まり：`COMPONENTS-031`、検査：`review`

ファイルを添付する場所を、ドラッグして落とす枠だけにしない。キーボードや読み上げで操る人と、指で操る端末の人は、ファイルを添付できない。ファイルを選ぶボタンを必ず置く。

```tsx
// NG：落とす枠だけで、ボタンがない
<div onDrop={e => addFiles(e.dataTransfer.files)}>ここにファイルをドロップ</div>

// OK：ボタンを置き、落とす操作はその上に足す
<FileUpload legend="添付ファイル" value={files} onChange={setFiles} />
```

### 受け付ける条件を、エラーで初めて知らせない

決まり：`COMPONENTS-032`、検査：`review`

`accept`、`maxSize`、`maxFiles` で条件を付けるときに、条件をエラーの文言だけで伝えない。選んで断られるまで、どのファイルなら添付できるのかが分からない。`description` に、選ぶ前に書く。

```tsx
// NG：選んでから初めて、PDFだけ、10 MBまでと分かる
<FileUpload legend="添付ファイル" value={files} onChange={setFiles} accept=".pdf" acceptLabel="PDF" maxSize={10 * 1024 * 1024} />

// OK
<FileUpload
  legend="添付ファイル"
  value={files}
  onChange={setFiles}
  accept=".pdf"
  acceptLabel="PDF"
  maxSize={10 * 1024 * 1024}
  description="PDFのファイルを、1個10 MBまで添付できます。"
/>
```

### 外側の fieldset の disabled で押せなくしない

決まり：`COMPONENTS-100`、検査：`review`

`FileUpload` を押せなくするときに、外側を `<fieldset disabled>` で包まない。中のボタンがネイティブの押せない状態になり、フォーカスが止まらず、押せない理由も読まれない。`FileUpload` の `disabled` を使い、理由を `description` に書く。

```tsx
// NG：外側の fieldset の disabled で、中のボタンをまとめて押せなくする
<fieldset disabled>
  <FileUpload legend="添付ファイル" value={files} onChange={setFiles} />
</fieldset>

// OK
<FileUpload
  legend="添付ファイル"
  value={files}
  onChange={setFiles}
  disabled
  description="承認の依頼を出した後は、添付ファイルを変えられません。変えるには、依頼を取り下げてください。"
/>
```
