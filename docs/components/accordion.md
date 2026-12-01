# アコーディオン

アコーディオンは、`Accordion` の中に `AccordionItem` を並べて置く。ネイティブの `<details>` と `<summary>` で描き、開閉、キーボードの操作（Enter、Space）、開閉の状態の読み上げは、ブラウザーに任せる。開閉の行は、高さ44px以上を押せる範囲にし、右端の下向きの矢印（`ChevronDownIcon`）を、開いているときに上向きにする。名前が折り返しても、矢印は名前の1行目に揃える。`Radio` と同じく、矢印を1行目の高さの枠（`h-lh`）に入れ、名前と矢印の組を `items-start` で並べて、その組を44pxの行の中央に置く（[layout/alignment.md](../layout/alignment.md) の「並びの揃え」）。1行のときは、名前も矢印も44pxの行の中央に来る。折り返したときは、行が上下の余白（`py-2`）の分だけ高くなる。矢印を回す動きは150msで、動きを減らす設定では止める。中身を開く動きは付けない。高さを動かすことになり、[interaction/motion.md](../interaction/motion.md) の「動き」で、動かすのは不透明度と位置だけと決めているためである。

同時に1つだけ開くときは、`exclusive` を付ける。`<details>` の `name` 属性で作り、1つを開くとブラウザーがほかを閉じる。`name` はページの中で共有されるので、`Accordion` がグループごとに重ならない値を作る。`name` 属性はBaseline 2024で、Chrome・Edge 120、Firefox 130、Safari 17.2から使える（[MDN](https://developer.mozilla.org/en-US/docs/Web/API/HTMLDetailsElement/name)、[Chrome for Developers](https://developer.chrome.com/docs/css-ui/exclusive-accordion)）。対応しないブラウザーでは、同時にいくつでも開ける形になるだけで、開閉はできる。

開閉の行（`summary`）には、見出しの要素を入れない。`summary` はボタンとして読み上げられ、中の見出しは、読み上げの見出しの一覧に出ないことがある（[Scott O'Hara「details summary」](https://www.scottohara.me/blog/2022/09/12/details-summary.html)）。見出しは、アコーディオンの前に置く。項目ごとに見出しの一覧から移りたい内容なら、畳まずに見出しと本文で並べる。

| 部品 | props | 値 | 決まり |
| --- | --- | --- | --- |
| `Accordion` | `exclusive` | `true`、`false` | 省いたときは `false` で、いくつでも同時に開ける。`true` にすると、同時に1つだけ開く |
| `AccordionItem` | `label` | 文字列 | 開閉の行に出す名前。文字列だけを受け取り、見出しの要素は入れない |
| `AccordionItem` | `defaultOpen` | `true`、`false` | 最初に開いておく。開いた後の開閉は、ブラウザーが持つ |
| `AccordionItem` | `onToggle` など | `details` の標準の属性 | そのまま受け取る。`name`、`open`、`title` は受け取らない |
| どちらも | `className` | 余白と幅のクラス | 外側の配置だけに使う |

```tsx
<section>
  <h2 className="mb-4 text-xl font-semibold">よくある質問</h2>
  <Accordion exclusive>
    <AccordionItem label="ゴミ箱に移動したドキュメントは、いつ消えますか" defaultOpen>
      <p>ゴミ箱に移動してから30日後に、完全に削除されます。</p>
    </AccordionItem>
    <AccordionItem label="共有したリンクを止めるには">
      <p>共有の設定で「リンクを知っている全員」をオフにします。</p>
    </AccordionItem>
  </Accordion>
</section>
```

## 禁止事項

### アコーディオンの開閉の行に見出しを入れない

決まり：`COMPONENTS-026`、検査：`review`

アコーディオンの開閉の行（`summary`）の中に、`h2` や `h3` のような見出しを置かない。`summary` はボタンとして読み上げられ、中の見出しは、読み上げの見出しの一覧に出ないことがある。見出しはアコーディオンの前に置き、開閉の行は文字だけにする。

```tsx
// NG
<details>
  <summary><h3>共有したリンクを止めるには</h3></summary>
  …
</details>

// OK
<h2>よくある質問</h2>
<Accordion>
  <AccordionItem label="共有したリンクを止めるには">…</AccordionItem>
</Accordion>
```
