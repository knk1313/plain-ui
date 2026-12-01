# エージェントの考え

エージェントの考えは、AIが返答の前に考えた過程を、たたんだ形で返答の上に置くブロックである。`AgentThinking` で置く。

既定はたたんでおき、「考えた過程を見る」を押すと開く。考えた過程は、返答を確かめたい人だけが読むもので、返答の本文より先に読ませないためである（COMPONENTS-119）。閉じた行には、考えている間は「考えています（12秒）」と、何秒考えているかを書き、考え終わったら「12秒考えました」と書く。60秒からは「1分5秒」のように書く。

秒数は、使う側が持つ。考えている間は、1秒ごとに増やして `seconds` に渡す。サーバーが考えた時間を返すなら、その値を渡す。

考えている間は、閉じた行にスピナーを出す。スピナーの回転は、動きを減らす設定では止まり、「考えています」の文字で考えていることが分かる。考え終わったら（返答の文が出始めたら）、`thinking` を `false` にする。

読み上げの領域は持たない。1秒ごとに変わる秒数を読み上げると、読み上げが割り込み続けるためである（COMPONENTS-120）。返答を待っていることは、メッセージの並びの末尾の `ReplyLoader` で1回だけ伝え（[返答ローダー](./reply-loader.md)）、`AgentThinking` が出たら、その表示が進行中を示すので、`ReplyLoader` の `pending` を `false` にする。返答の文が出始めたときと同じ扱いである。

| props | 値 | 決まり |
| --- | --- | --- |
| `thinking` | `true`、`false` | 考えている間は `true` にする |
| `seconds` | 数値 | 考えた秒数。負の値と小数は、0以上の整数にそろえて書く |
| `children` | 文字列か要素 | 考えた過程の文。改行はそのまま出す |
| `className` | 余白と幅のクラス | 外側の配置だけに使う |

```tsx
const [seconds, setSeconds] = useState(0);
useEffect(() => {
  if (!thinking) return;
  const timer = setInterval(() => setSeconds(s => s + 1), 1000);
  return () => clearInterval(timer);
}, [thinking]);

<article className="space-y-2">
  <AgentThinking thinking={thinking} seconds={seconds}>
    {thought}
  </AgentThinking>
  <p>{reply}</p>
</article>
```

## エージェントの考えの作り方

ネイティブの `<details>` と `<summary>` で作り、開閉、キーボード（Enter・Space）、開閉の状態の読み上げは、ブラウザーに任せる（[アコーディオン](./accordion.md)と同じ）。押せる範囲は、閉じた行の全体で高さ44px以上にする。考えた過程は、返答の本文と分けるため、左の線（`border-l`）で区切り、補足の文字の色（`muted-foreground`）で書く。

## 禁止事項

### 考えた過程を、開いたまま返答の前に置かない

決まり：`COMPONENTS-119`、検査：`review`

考えた過程を、開いた状態で返答の上に置かない。利用者は、求めた返答より先に長い過程を読まされ、読み上げでも返答にたどり着くまでに時間がかかる。既定はたたんでおき、読みたい人が開く。

```tsx
// NG
<p className="text-muted-foreground">{thought}</p>
<p>{reply}</p>

// OK
<AgentThinking thinking={false} seconds={12}>{thought}</AgentThinking>
<p>{reply}</p>
```

### 考えている秒数を、読み上げの領域に入れない

決まり：`COMPONENTS-120`、検査：`review`

「考えています（12秒）」のような、1秒ごとに変わる文字を、`aria-live` の領域に入れない。秒数が変わるたびに読み上げが割り込み、ほかの操作ができなくなる。待っていることは、`ReplyLoader` で1回だけ伝える。

```tsx
// NG
<p aria-live="polite">考えています（{seconds}秒）</p>

// OK
<AgentThinking thinking seconds={seconds}>{thought}</AgentThinking>
```
