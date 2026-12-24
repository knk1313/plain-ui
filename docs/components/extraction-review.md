# 抽出結果のレビュー

AIが請求書や文書から抽出した項目を、元データの根拠と照らして確かめるときは、`ExtractionReview` を使う。項目ごとに、承認、要修正、値の修正を選ぶ。

項目を1行ずつ並べる。行には、項目の名前、抽出した値、信頼度（`confidence`）、状態のバッジを出す。信頼度、状態のバッジ、開閉の矢印は、行をまたいで縦にそろう決まった幅の列に置く。信頼度が `lowConfidence`（既定は0.8）より低く、まだ判断していない項目は、状態のバッジを「未確認」ではなく「要確認」にする。行を押すと、下に元データの根拠（`source`）と操作が開く。一覧の上に、未確認の件数と要修正の件数を `role="status"` で出す。

状態は、未確認、承認済み、修正して承認、要修正の4つである。操作は、承認、要修正、値を直す、取り消すの4つで、判断した項目には「取り消す」が出て、未確認に戻せる。値を直すときは、入力欄に直した値を書いて保存する。空の値は保存しない。判断を変えたときと直し終えたときは、フォーカスを項目の行へ移し、「値を直す」を押したときは入力欄へ移す。直した値は、行の値として出る。

元データの種類は問わない。根拠は、呼び出し側が要素で渡す（引用の文、画像の切り抜き、表のセルなど）。元データの全体を見せる画面と、その中の該当箇所の強調は、使う側で作る。強調するために、選んでいる項目の `id` を `selectedId` で受け取り、`onSelect` で選びが変わったことを知らせる。

項目が多いときも、一覧は1行ずつの高さで並べ、根拠は選んだ項目だけを開く。768px未満では、値を名前の下の行に移す。

| props | 値 | 決まり |
| --- | --- | --- |
| `items` | `ExtractedItem` の配列 | 項目。`id`、`label`、`value` が必須で、`confidence`（0〜1）、`source` は省ける |
| `decisions` | `Record<string, ExtractionDecision>` | 項目ごとの判断。`{ status: "accepted" \| "rejected" }` か `{ status: "edited", value }`。キーのない項目は未確認 |
| `onDecide` | `(id: string, decision: ExtractionDecision \| undefined) => void` | 判断を変えるときに呼ぶ。`undefined` は取り消し |
| `selectedId` | 文字列 | 開いている項目の `id`。使う側で持つ |
| `onSelect` | `(id: string \| undefined) => void` | 項目を押したときに呼ぶ。開いている項目をもう一度押したときは `undefined` |
| `lowConfidence` | 数 | これより低い信頼度に「要確認」を付ける。省いたときは0.8 |
| `emptyMessage` | 文字列 | 項目がないときの文。省いたときは「抽出した項目はありません。」 |
| `className` | 余白と幅のクラス | 外側の配置だけに使う |

```tsx
<ExtractionReview
  items={fields}
  decisions={decisions}
  onDecide={(id, decision) => setDecisions(prev => withDecision(prev, id, decision))}
  selectedId={selectedId}
  onSelect={setSelectedId}
/>
```

## 抽出結果のレビューの作り方

[Badge](./badge.md)、[Button](./button.md)、[Input](./input.md) を合成する。抽出そのものと、元データの表示は作らない。
