# ツールチップ

アイコンだけのボタンの名前や、短い補足を目で見る人にも示すときは、`Tooltip` で対象を包む。マウスを乗せてから0.5秒後と、キーボードでフォーカスしたときにすぐ出す。マウスを離してから0.1秒後と、フォーカスが外れたとき、Escキーを押したときに消える。ツールチップの上へマウスを移しても消えないので、文字を拡大して読める（WCAG 1.4.13）。

ツールチップの文字は、対象の `aria-describedby` で結ぶ。アイコンだけのボタンでは、`aria-label` と同じ文字を `content` に渡す。

| props | 値 | 決まり |
| --- | --- | --- |
| `content` | 文字列 | 出す文字。名前か1文の短い補足にする。押せるものや大事な情報は入れない（タッチの画面では見えない） |
| `children` | 要素を1つ | 対象。`Button` のように、受け取った props を DOM の要素へそのまま渡す部品にする。`aria-describedby`、`onFocus`、`onBlur`、`onPointerEnter`、`onPointerLeave`、`style` を渡していれば、ツールチップの分と両方が効く |

```tsx
<Tooltip content="共有する">
  <Button variant="ghost" size="icon" aria-label="共有する"><ShareIcon aria-hidden="true" className="size-4" /></Button>
</Tooltip>
```

ツールチップは `popover="manual"` で最前面の層に出し、`z-index` は付けない。`popover="auto"` で出すと、開いているメニューがツールチップを出すたびに閉じてしまうためである。`popover="hint"` は、対応していないブラウザがあるため使わない。Escキーは、ツールチップが出ている間はツールチップだけを消し、ダイアログには伝えない。もう一度押すと、ダイアログが閉じる。

置き方は[メニューの作り方](./menu.md#メニューの作り方)と同じく、CSSのanchor positioningで対象の真下の中央に置き（`position-area: block-end`）、下に入りきらないときは上に出す（`position-try-fallbacks: flip-block`）。anchor positioningに対応していないブラウザでは、出したときに、対象の位置から計算して置く。計算の処理（`lib/anchor.ts`）は、メニュー、ポップオーバーと共有する。

## 禁止事項

### ツールチップに押せるものや大事な情報を入れない

決まり：`COMPONENTS-024`、検査：`review`

ツールチップの中に、リンクやボタンのような押せるものや、操作に欠かせない情報を入れない。タッチの画面ではツールチップが出ず、押すことも読むこともできない。押せるものは画面に直接置き、大事な情報は本文に書く。`content` は文字列だけを受け取る。

```tsx
// NG：ツールチップでしか、保存の期限が分からない
<Tooltip content="下書きは30日後に消えます。">
  <Button variant="ghost" size="icon" aria-label="下書きを保存する"><SaveIcon aria-hidden="true" className="size-4" /></Button>
</Tooltip>

// OK：大事な情報は本文に書き、ツールチップには名前だけを出す
<p className="text-sm text-muted-foreground">下書きは30日後に消えます。</p>
<Tooltip content="下書きを保存する">
  <Button variant="ghost" size="icon" aria-label="下書きを保存する"><SaveIcon aria-hidden="true" className="size-4" /></Button>
</Tooltip>
```
