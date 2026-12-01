# コンポーザーローダー

AIやチャットに送ったメッセージの返答を待っている間に、メッセージの並びの末尾（返答が出る場所）で、進行中であることを示す。`ComposerLoader` で置く。スピナーと「返答を生成しています」の文言を出し、読み上げでも同じ文言を1回だけ伝える。

`ComposerLoader` は、メッセージの並びの末尾に、生成していない間も置いたままにする。入力欄の上や下には置かない（COMPONENTS-083）。返答の文が出始めたら、その文が生成中を示すので、`pending` を `false` にする。外側は、進行中でないときも中身が空の `role="status"`（`aria-live="polite"`）の領域であり、`pending` を `true` にすると、同じ領域に文言が入って読み上げられる。読み上げの領域が文言と一緒に後から入ると、読み上げられないことがあるためである（COMPONENTS-068）。

読み上げでは、返答を待っている間は「返答を生成しています」とだけ伝える。少しずつ増える返答の途中の文は読ませない。生成が終わったら、返答の全文を、使う側のメッセージの領域で `polite` で1回だけ読ませる（COMPONENTS-067）。この部品は進行中の知らせだけを持ち、全文の読み上げは持たない。生成が終わったときに「生成しました」のような完了の文言も出さない。全文の読み上げと二重になるためである。

スピナーは、処理中を示す回転として、生成が終わるまで回し続けてよい（[interaction/motion.md](../interaction/motion.md) の例外）。動きを減らす設定にしている利用者には回さず、文言で進行中を伝える。生成の止め方は、この部品ではなく、入力欄の送信のボタンを止めるボタンに替えて示す。止めるボタンは操作で、進行中の表示は返答の状態なので、別の場所に置く。

| props | 値 | 決まり |
| --- | --- | --- |
| `pending` | `true`、`false` | 返答を待っている間（文がまだ出ていない間）は `true` にする。生成が終わったとき、止めたとき、失敗したときは `false` にする。`false` の間は何も出さず、領域だけを残す |
| `label` | 文字列 | 進行中の文言。省いたときは「返答を生成しています」。見出しやボタンと同じ短い文言なので、句点を付けない。生成中に文言を書き換え続けない（書き換えるたびに読み上げられる） |
| `className` | 余白と幅のクラス | 外側の配置だけに使う |

```tsx
// メッセージの並びの末尾に置いたままにし、pending だけを切り替える。入力欄は別の場所に置く
<ol aria-label="メッセージ">{messages}</ol>
<ComposerLoader pending={waitingForReply} />
…
<Composer aria-label="メッセージ" value={draft} onChange={…} onSubmit={…} generating={generating} onStop={stop} />

// 返答のメッセージ：見せる文は読み上げの領域に入れない。
// 読み上げ用の見えない領域を置いたままにし、生成が終わったときだけ全文を入れて、1回だけ読ませる
<p>{reply}</p>
<div aria-live="polite" className="sr-only">{generating ? "" : lastReply}</div>
```

`aria-live` を `off` から `polite` に切り替えるだけでは、全文は読まれない。読み上げの領域は、中身が変わったときだけ読むため、切り替えた時点ですでに入っている文は読まない。終わったときに、空の領域へ全文を入れる。

## 禁止事項

### 生成の途中の文を読み上げさせない

決まり：`COMPONENTS-067`、検査：`review`

少しずつ増える返答の途中の文を、`aria-live` の領域に入れたまま読み上げさせない。増えるたびに読み上げが割り込み、入力も操作もできなくなる。待っている間は `ComposerLoader` で「返答を生成しています」とだけ伝え、全文は生成が終わってから1回だけ読ませる。

```tsx
// NG：生成中も、増えるたびに読み上げられる
<div aria-live="polite">{reply}</div>

// OK：待っている間は ComposerLoader で知らせ、全文は終わったときに見えない領域へ入れて1回だけ読ませる
<ComposerLoader pending={waitingForReply} />
<p>{reply}</p>
<div aria-live="polite" className="sr-only">{generating ? "" : lastReply}</div>
```

### 進行中の知らせを、生成のたびに出し入れしない

決まり：`COMPONENTS-068`、検査：`review`

`ComposerLoader` を、生成中だけ描く形で置かない。読み上げの領域が文言と一緒に後から DOM に入ると、読み上げられないことがある。置いたままにし、`pending` で中身を切り替える。

```tsx
// NG
{generating && <ComposerLoader pending />}

// OK
<ComposerLoader pending={waitingForReply} />
```

### 返答の進行中を、入力欄のそばに置かない

決まり：`COMPONENTS-083`、検査：`review`

「返答を生成しています」を、入力欄の上や下、横に置かない。入力欄のそばの表示は、利用者が入力している状態や、入力欄の状態（送信できる、できない）と受け取られる。返答を待っていることは、返答が出る場所であるメッセージの並びの末尾に置く。返答の文が出始めたら、その文が生成中を示すので消す。入力欄のそばには、操作である送信と、止めるのボタンだけを置く。

```tsx
// NG：入力欄の上に置く
<ComposerLoader pending={waitingForReply} />
<Composer … />

// OK：メッセージの並びの末尾に置く
<ol aria-label="メッセージ">{messages}</ol>
<ComposerLoader pending={waitingForReply} />
…
<Composer … generating={generating} onStop={stop} />
```
