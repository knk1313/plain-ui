# コンポーザー

AIやチャットに送る文章の入力には、`Composer` を使う。複数行の入力欄（[Textarea](./textarea.md)）と送信のボタンを横に並べ、全体を1つの `<form>` にする。

Enter キーで送信し、Shift+Enter キーで改行する。かな漢字の変換を確定する Enter キーでは送らない（[a11y.md](../a11y.md#かな漢字の変換中のキーを部品の操作に使わない) の A11Y-016）。空のときと、空白と改行だけのときは送らない。送信のボタンは押せるままにし、空で押したときは、入力欄へフォーカスを移す（[interaction/states.md](../interaction/states.md) の押せない状態）。

タッチの画面（`matchMedia("(pointer: coarse)")` に当てはまる画面）では、Enter キーで改行し、送信は送信のボタンだけで行う。画面のキーボードには Shift+Enter キーがなく、Enter キーで送ると改行を入れられないためである。画面のキーボードの Enter キーの表示（`enterKeyHint`）も、押したときの働きに合わせ、タッチの画面では `enter`、ほかの画面では `send` にする。

送信のボタンを続けて2回押しても、Enter キーを続けて押しても、1回だけ送る。`onSubmit` を呼んだ後は、使う側が `value` か `generating` を変えるまで、もう一度は呼ばない。送信を非同期で始め、画面を描き直す前にもう一度押されても、同じ文章を二重に送らないためである。送らなかったとき（添付のアップロード中など）は、`onSubmit` で `false` を返す。続けて送れる状態に戻る。`false` は、`async` にしない関数から、その場で返す（`Promise` で返した値は見ない）。`Promise` を返したときは、成功しても失敗しても、終わったら続けて送れる状態に戻る（失敗しても `value` と `generating` を変えない使い方があるため）。

```tsx
onSubmit={value => {
  if (uploading) {
    // 送れない理由を notice で伝え、false を返して、続けて送れるようにする
    setNotice("アップロードが終わってから送信してください。");
    return false;
  }
  void send(value);
}}
```

送信した後の返答を生成している間（`generating`）は、送信のボタンを「生成を止める」のボタンに替える。同じボタンの文言と働きを替えるので、送信のボタンを押した後もフォーカスはボタンに残る。文言が替わってもボタンの幅は変えない。生成中も入力欄には書けるが、Enter キーでも送信のボタンでも送らない。

送信のボタンは、768px以上の広い画面では、文字（「送信する」「生成を止める」）で示して、入力欄の右に横に並べる。768px未満の狭い画面では、入力欄の右に、`beside` のボタン（添付など）の下へ送信のボタンを縦に並べ、どのボタンも `Button` の `size="icon"`（アイコンだけの44px四方）にそろえる（送信は矢印、生成を止めるは四角）。幅は `matchMedia` で調べ、幅が変わっても同じボタンの要素のまま `size` を替える。狭い画面では、文字のボタンを並べると入力欄の幅が足りなくなるためである。狭い画面のボタンの名前は `aria-label` に置くので、広い画面と同じ名前で読み上げる（COMPONENTS-082）。

入力欄の高さは、行の数に合わせて伸ばす。最小は3行、最大は `Textarea` と同じ240px（`max-h-60`）にし、超えたら中をスクロールする。`field-sizing` に対応しないブラウザでも、改行の数から行数（3〜8行）を決めて伸ばす。

文章は使う側で持つ。`value` と `onChange` で入力中の文章を渡し、`onSubmit` で送る。送った後に入力欄を空にするのも、使う側で行う。送信に失敗したときは、入力した文章を消さない（[interaction/result.md](../interaction/result.md) の「失敗したときに入力内容を消さない」）。

添付したファイルは `above`（入力欄の上）、添付やパネルを開くボタンは `beside`（入力欄の横、送信のボタンの前）、送信できない理由のような、送信の操作全体への知らせは `notice`（入力欄のすぐ上）に置く。`above` と、`notice` と入力欄の組の間は16px離し、別の塊にする。添付ごとの状態（アップロード中、エラー）は、添付の一覧の中に置き、`notice` の知らせと同じ塊にしない（[COMPONENTS-081](./composer-attachments.md)）。返答を待っている表示は、コンポーザーには置かず、メッセージの並びの末尾に置く（[COMPONENTS-083](./reply-loader.md)）。

| props | 値 | 決まり |
| --- | --- | --- |
| `value` | 文字列 | 入力中の文章 |
| `onChange` | `(value: string) => void` | 入力のたびに、新しい文章で呼ぶ |
| `onSubmit` | `(value: string) => void \| boolean \| Promise<void>` | 送るときに、入力中の文章で呼ぶ。空白だけのとき、生成中、`disabled` のときは呼ばない。呼んだ後は、`value` か `generating` が変わるまで呼ばない。送らなかったときは `false` を返す |
| `generating` | `true`、`false` | 返答を生成している間は `true`。送信のボタンを「生成を止める」に替え、Enter キーでも送らない。省いたときは `false` |
| `onStop` | `() => void` | 「生成を止める」を押したときに呼ぶ。`generating` を渡すときは必ず渡す |
| `above` | 要素 | 入力欄の上に置く内容。添付したファイルのチップを並べる |
| `beside` | 要素 | 入力欄の横、送信のボタンの前に置く内容。添付するボタン、パネルを開くボタン。狭い画面では送信のボタンの上に縦に並ぶので、アイコンだけの44pxのボタンを置く |
| `notice` | 要素 | 入力欄のすぐ上に置く、送信の操作全体への知らせ（送信できない理由など）。入力欄との間は、知らせの側で `mb-2` を空ける。知らせがないときも読み上げの領域（`aria-live`）は置いたままにする |
| `aria-label`、`aria-labelledby` | 文字列 | 入力欄の名前。見える見出しやラベルがなければ `aria-label` を付ける。名前がないと、開発時に `console.warn` で1回だけ知らせる |
| `className` | 余白と幅のクラス | 外側の配置だけに使う |
| `ref` | `Ref<HTMLTextAreaElement>` | 入力欄（`textarea`）の要素を受け取る。[コンポーザーパネル](./composer-panel.md)の `anchor`、[添付ファイル](./composer-attachments.md)の `emptyFocusRef`、フォーカスを入力欄へ戻す操作に、同じ `ref` を渡す。描いた直後（effect より前）に入る |

`placeholder`、`name`、`maxLength`、`disabled` のような `textarea` の標準の属性は、入力欄にそのまま渡す。`disabled` は、送信のボタンも押せなくする。押せない理由は、近くに書いて `aria-describedby` で結ぶ。

```tsx
const [message, setMessage] = useState("");
const [generating, setGenerating] = useState(false);
const inputRef = useRef<HTMLTextAreaElement>(null);

<Composer
  ref={inputRef}
  aria-label="メッセージ"
  placeholder="メッセージを入力"
  value={message}
  onChange={setMessage}
  onSubmit={async value => {
    setGenerating(true);
    try {
      await send(value);
      setMessage("");
    } finally {
      setGenerating(false);
    }
  }}
  generating={generating}
  onStop={stop}
  above={
    files.length > 0 && (
      <ul className="flex flex-wrap items-center gap-2" aria-label="添付したファイル">
        {files.map(file => (
          <li key={file.id}>
            <Chip onRemove={() => removeFile(file.id)} removeLabel={`「${file.name}」を外す`}>{file.name}</Chip>
          </li>
        ))}
      </ul>
    )
  }
  beside={
    <Button variant="ghost" size="icon" aria-label="ファイルを添付する">
      <PaperclipIcon aria-hidden="true" className="size-4 text-icon" />
    </Button>
  }
/>
```

## 禁止事項

### かな漢字の変換を確定する Enter で送らない

決まり：`COMPONENTS-065`、検査：`review`

Enter キーで送る入力欄では、変換中の Enter キーを送信として扱わない。変換を確定しようとしただけで、書きかけの文章が送られる。判定の仕方は [a11y.md](../a11y.md#かな漢字の変換中のキーを部品の操作に使わない) の A11Y-016 に書く。`Composer` はこの判定を持つので、使う側で Enter キーの送信を作り直さない。

```tsx
// NG
onKeyDown={event => {
  if (event.key === "Enter" && !event.shiftKey) send();
}}

// OK
onKeyDown={event => {
  if (event.key !== "Enter" || event.shiftKey) return;
  if (event.nativeEvent.isComposing || event.keyCode === 229) return;
  event.preventDefault();
  send();
}}
```

### 生成中に止める手段を隠さない

決まり：`COMPONENTS-066`、検査：`review`

返答を生成している間に、送信のボタンを押せなくするだけにしない。意図と違う返答や、長すぎる返答を、終わるまで待つしかなくなる。`generating` と `onStop` を渡し、送信のボタンを「生成を止める」のボタンに替える。

```tsx
// NG：生成中は押せないだけで、止められない
<Composer value={message} onChange={setMessage} onSubmit={send} disabled={generating} />

// OK：生成中は「生成を止める」のボタンに替わる
<Composer value={message} onChange={setMessage} onSubmit={send} generating={generating} onStop={stop} />
```

### 狭い画面で、文字のボタンを入力欄の横に並べない

決まり：`COMPONENTS-082`、検査：`review`

768px未満の画面で、入力欄の横に、文字のボタン（「添付する」「送信する」）を横に並べない。入力欄の幅が足りなくなり、入力できる文章が短く見える。狭い画面では、ボタンをアイコンだけにして、入力欄の右に縦に並べ、44px四方にそろえる。名前は `aria-label` に置く。`Composer` は送信のボタンにこの形を持つので、`beside` には、アイコンだけの `size="icon"` のボタンを置く。

```tsx
// NG：文字のボタンを横に並べる
<Composer beside={<Button>ファイルを添付する</Button>} … />

// OK：アイコンだけで、名前は aria-label に置く
<Composer
  beside={
    <Button variant="ghost" size="icon" aria-label="ファイルを添付する">
      <PaperclipIcon aria-hidden="true" className="size-4 text-icon" />
    </Button>
  }
  …
/>
```

### 入力欄の下に、出たり消えたりする内容を置かない

決まり：`COMPONENTS-084`、検査：`review`

コンポーザーは画面の下端に置くので、入力欄と送信のボタンの下に、エラーや知らせのような、出たり消えたりする内容を置かない。出たときに、入力欄とボタンが押し上げられて動き、押そうとした位置からボタンが外れる。知らせは `notice` で入力欄のすぐ上に置く。上に出る分は、コンポーザーの領域が上へ伸びるだけで、入力欄とボタンは動かない。

```tsx
// NG：入力欄の下に知らせを出す
<Composer … />
{notice && <p className="text-danger-text">{notice}</p>}

// OK：入力欄のすぐ上に出す
<Composer
  notice={<div aria-live="polite">{notice && <p className="mb-2 text-danger-text">{notice}</p>}</div>}
  …
/>
```
