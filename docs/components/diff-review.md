# 差分のレビュー

AIが出したコードの変更を確かめ、変更の塊（hunk）ごとに承認か却下を決めるときは、`DiffReview` を使う。

ファイルごとにたためる枠を並べ、中に塊を縦に並べる。塊の見出しの右に、却下と承認のボタンを置く。決めた塊は、ボタンの代わりに「承認済み」「却下済み」のバッジと「取り消す」を出し、未確認に戻せる。画面の下には、未確認の件数と、承認、却下、未確認の割合の帯、「すべて却下」と「すべて承認」を置く。

判断の単位は塊である。行ごとの判断は持たない。塊の一部だけを採りたいときは、使う側で塊を分けて渡す。ファイルの単位の判断も持たない。ファイルの中の塊をすべて決める操作は、使う側が塊の `id` を集めて `onDecide` を呼ぶ。「すべて」の操作は、未確認の塊だけを対象にし、判断済みの塊は変えない。

判断は使う側で持つ。`decisions` に塊の `id` と判断を渡し、`onDecide` で受ける。1つの塊も、まとめての操作も、同じ関数で受ける。実際にファイルへ反映する処理は、部品の外で行う。

表示は、統合（消した行と足した行を縦に並べる）と左右（左に消した行、右に足した行）を、右上の切り替えで選ぶ。切り替えは部品の中で持つ。行の追加と削除は、色に加えて先頭の印（`+`、`−`）と、読み上げ用の「追加」「削除」の文字で伝える。長い行は折り返さず、横にスクロールする。左右の表示は、消した行と足した行の数が違うとき、足りない側に1行ずつの空きを入れ、同じ行を同じ高さにそろえる。幅をちょうど半分ずつに固定し、左と右それぞれの中で、別々に横にスクロールする。

塊にフォーカスしているとき、A で承認、R で却下する。変換中と、修飾キーつきのキーは使わない。中のボタンにフォーカスがあるときは使わない。ボタンで判断を変えたときは、押したボタンが替わるので、フォーカスを塊へ移す。件数は `role="status"` で、判断が変わるたびに読み上げる。

| props | 値 | 決まり |
| --- | --- | --- |
| `files` | `DiffFile` の配列 | 差分。ファイル（`id`、`path`、`title`、`hunks`）、塊（`id`、`title`、`lines`）、行（`type`、`content`、`oldNumber`、`newNumber`）の順に入れ子にする。`id` は全体で重ならない文字列 |
| `decisions` | `Record<string, "accepted" \| "rejected">` | 塊ごとの判断。キーのない塊は未確認 |
| `onDecide` | `(hunkIds: string[], decision: DiffDecision \| undefined) => void` | 判断を変えるときに呼ぶ。`undefined` は取り消し |
| `defaultView` | `unified`、`split` | 表示の初めの値。省いたときは `unified` |
| `defaultCollapsed` | `true`、`false` | ファイルを初めからたたむか。省いたときは開く。たたんだ見出しには、未確認の件数を出す |
| `emptyMessage` | 文字列 | 差分がないときの文。省いたときは「変更はありません。」 |
| `className` | 余白と幅のクラス | 外側の配置だけに使う |

```tsx
const [decisions, setDecisions] = useState<Record<string, DiffDecision>>({});

<DiffReview
  files={files}
  decisions={decisions}
  onDecide={(ids, decision) =>
    setDecisions(prev => {
      const next = { ...prev };
      for (const id of ids) decision ? (next[id] = decision) : delete next[id];
      return next;
    })
  }
/>
```

## 差分のレビューの作り方

[SegmentedControl](./segmented-control.md)、[Badge](./badge.md)、[Button](./button.md) を合成する。差分の計算は持たない。呼び出し側が、行の種類つきのデータで渡す。構文の色分けも持たない。
