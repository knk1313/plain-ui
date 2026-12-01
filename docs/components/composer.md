# コンポーザー

AIやチャットに送る文章の入力には、`Composer` を使う。複数行の入力欄（[Textarea](./textarea.md)）と送信のボタンを横に並べ、全体を1つの `<form>` にする。

Enter キーで送信し、Shift+Enter キーで改行する。かな漢字の変換を確定する Enter キーでは送らない。空のときと、空白と改行だけのときは送らない。送信のボタンは押せるままにし、空で押したときは、入力欄へフォーカスを移す（[interaction/states.md](../interaction/states.md) の押せない状態）。

送信した後の返答を生成している間（`generating`）は、送信のボタンを「生成を止める」のボタンに替える。同じボタンの文言と働きを替えるので、送信のボタンを押した後もフォーカスはボタンに残る。文言が替わってもボタンの幅は変えない。生成中も入力欄には書けるが、Enter キーでも送信のボタンでも送らない。

入力欄の高さは、行の数に合わせて伸ばす。最小は3行、最大は `Textarea` と同じ240px（`max-h-60`）にし、超えたら中をスクロールする。`field-sizing` に対応しないブラウザでも、改行の数から行数（3〜8行）を決めて伸ばす。

文章は使う側で持つ。`value` と `onChange` で入力中の文章を渡し、`onSubmit` で送る。送った後に入力欄を空にするのも、使う側で行う。送信に失敗したときは、入力した文章を消さない（[interaction/result.md](../interaction/result.md) の「失敗したときに入力内容を消さない」）。

添付したファイル、生成中の表示、候補やコマンドのパネルを開くボタンは、`above`（入力欄の上）と `beside`（入力欄と送信のボタンの間）に置く。

| props | 値 | 決まり |
| --- | --- | --- |
| `value` | 文字列 | 入力中の文章 |
| `onChange` | `(value: string) => void` | 入力のたびに、新しい文章で呼ぶ |
| `onSubmit` | `(value: string) => void` | 送るときに、入力中の文章で呼ぶ。空白だけのとき、生成中、`disabled` のときは呼ばない |
| `generating` | `true`、`false` | 返答を生成している間は `true`。送信のボタンを「生成を止める」に替え、Enter キーでも送らない。省いたときは `false` |
| `onStop` | `() => void` | 「生成を止める」を押したときに呼ぶ。`generating` を渡すときは必ず渡す |
| `above` | 要素 | 入力欄の上に置く内容。添付したファイルのチップを並べる |
| `beside` | 要素 | 入力欄と送信のボタンの間に置く内容。添付するボタン、生成中の表示、パネルを開くボタン |
| `aria-label`、`aria-labelledby` | 文字列 | 入力欄の名前。見える見出しやラベルがなければ `aria-label` を付ける。名前がないと、開発時に `console.warn` で1回だけ知らせる |
| `className` | 余白と幅のクラス | 外側の配置だけに使う |

`placeholder`、`name`、`maxLength`、`disabled` のような `textarea` の標準の属性は、入力欄にそのまま渡す。`disabled` は、送信のボタンも押せなくする。押せない理由は、近くに書いて `aria-describedby` で結ぶ。

```tsx
const [message, setMessage] = useState("");
const [generating, setGenerating] = useState(false);

<Composer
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

Enter キーで送る入力欄では、変換中の Enter キーを送信として扱わない。変換を確定しようとしただけで、書きかけの文章が送られる。`isComposing` に加え、変換中のキーを示す `keyCode` の229も見る。Safari は、変換を確定した直後の `keydown` で `isComposing` を `false` にする。`Composer` はこの判定を持つので、使う側で Enter キーの送信を作り直さない。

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
