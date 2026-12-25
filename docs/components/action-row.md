# 文字と操作の行

見出しや名前の右に、その対象への操作のボタンを置く行は、`ActionRow` で組む。文字と操作が1行に収まるときは横に並べ、収まらないときは操作を文字の下に送る。

| props | 値 | 決まり |
| --- | --- | --- |
| `children` | 見出しか名前 | 見出しの要素（`h2` など）は、使う側で選んで渡す。切り詰めず、折り返して全文を見せる |
| `actions` | `Button`、`LinkButton` | 操作を1つ以上置く。入りきらないときは、ボタンごと次の行に送る |
| `className` | 余白と幅のクラス | 外側の配置だけに使う |

並びは、画面の幅ではなく、置いた場所の幅と文字の長さで決まる。`md:flex-row` のようなブレークポイントは付けない。題の長さは利用者が決めるので、同じ画面の幅でも、横に並ぶ行と並ばない行がある。

説明の文章は `children` に入れず、`ActionRow` の下に置く。文章は1行に収まらないので、操作がいつも下に移る。アイコンだけのボタンを文章の横に置くときは、`ActionRow` を使わず、1行目に揃える（[並びの揃え](../layout/alignment.md)）。

```tsx
<ActionRow actions={<Button onClick={share}>共有する</Button>}>
  <h2 className="text-xl font-bold">{document.title}</h2>
</ActionRow>
```
