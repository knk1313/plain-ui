# チェックボックス

オンとオフを選ぶ項目（同意、通知の設定）と、一覧の複数選択は、`Checkbox` で置く。中身はネイティブの `<input type="checkbox">` で、キーボードの操作（Tabキーで移り、スペースキーで切り替える）と読み上げは、ブラウザに任せる。

見た目の箱は20px（`rounded-sm`）にし、押せる範囲は、箱の外へ見えない領域で広げて44×44pxにする（`Button` の `sm` と同じ形）。並びの大きさは見た目の箱のままなので、表の行に置いても、行がほかの表より高くならない。ラベルの文字を渡すと、`Radio` と同じく、箱を文字の1行目の高さの枠（`h-lh`）に入れて文字と `items-start` で並べ、その組を44pxの行の中央に置く。1行のときは、箱も文字も44pxの行の中央に来る。狭い幅や文字の拡大で折り返しても、箱は1行目に揃う。文字を押しても切り替わり、行の全体（44px以上）が押せる範囲になる。ラベルの文字は1行に収まる短い文言にし、補足はチェックボックスの外に書く。

押せる範囲は、箱の上下左右に12pxずつはみ出す（ラベルの文字と組み合わせたときは、行が44px以上あるので、外へは左にだけはみ出す）。ほかの押せる要素や、入れ物の端（`overflow-hidden` の枠）に12px以内で寄せない。表のセルの `px-4` は、そのまま足りる。

表の行の選択のように、ラベルの文字を置かないときは、`aria-label` で何を選ぶのかを書く（「週次の定例の議事録を選ぶ」）。複数行の文章の横に置くときは、[layout/alignment.md](../layout/alignment.md) の「並びの揃え」に従い、アイコンと同じく1行目の高さの枠（`h-lh`）に入れて1行目に揃え、`aria-labelledby` で1行目を指す。

| props | 値 | 決まり |
| --- | --- | --- |
| `children` | ラベルの文字 | 1行に収まる短い文言にする。省くときは、`aria-label` か `aria-labelledby` を必ず付ける |
| `indeterminate` | `true`、`false` | 一部だけ選んだ状態にし、チェックの代わりに横線を出す。一覧の「すべて選ぶ」で、選んだ行が一部だけのときに使う。押しても渡した値のままなので、`onChange` で選んだ行と一緒に変える。省いたときは `false` |
| `checked`、`defaultChecked`、`onChange`、`disabled`、`aria-invalid`、`aria-describedby` | 標準の属性 | `input` にそのまま渡す。エラーは、チェックボックスのすぐ下に `FieldError` をいつも置いて出し、`aria-describedby` で結び付ける（[form.md](../form.md)）。押せない状態は全体を薄くし、押せない理由を近くに書く（[interaction/states.md](../interaction/states.md)） |
| `className` | 余白と幅のクラス | ラベルの文字を渡したときは `label` に、省いたときは20pxの箱の枠に付ける |

```tsx
<Checkbox checked={agreed} onChange={e => setAgreed(e.target.checked)} aria-invalid={!!error || undefined} aria-describedby={error ? "terms-error" : undefined}>
  利用規約に同意する
</Checkbox>
<FieldError id="terms-error">{error}</FieldError>

// 表の「すべて選ぶ」と、行の選択
<Checkbox aria-label="すべて選ぶ" checked={all} indeterminate={some} onChange={toggleAll} />
<Checkbox aria-label={`${row.title}を選ぶ`} checked={selected.has(row.id)} onChange={() => toggle(row.id)} />
```
