# セレクト

決まった選択肢から1つを選ぶ入力欄は、`Select` で置く。ネイティブの `<select>` をそのまま使い、選択肢は `<option>` で渡す。閉じた状態の見た目（枠線、高さ、角の丸み、フォーカス、エラー）は `Input` とそろえ、右端の下向きの矢印はアイコンで描く。

開いた選択肢のリストは、`appearance: base-select` に対応するブラウザーでだけ、メニューと同じ面（`bg-popover`、`rounded-lg`、`shadow-md`）で描く。対応しないブラウザーでは、OSの既定のリストのままにする。どちらでも、キーボードの操作と読み上げはブラウザーに任せ、自作のリストボックスは作らない。

| props | 値 | 決まり |
| --- | --- | --- |
| `value`、`defaultValue`、`onChange`、`name`、`required`、`disabled`、`aria-*` | `select` の標準の属性 | そのまま `select` に渡す。`multiple` と `size` は受け取らない |
| `children` | `<option>`（`<optgroup>` も可） | 選択肢。`<option>` の中には文字だけを書く |
| `placeholder` | 文字（例：`"選択してください"`） | まだ選んでいないときに出す文字。渡すと、選べない空の選択肢（`<option value="" disabled>`）を先頭に置く。`value` も `defaultValue` も渡さないときは、空の選択肢を選んだ状態で始める。空の選択肢を選んでいる間は、文字を `text-muted-foreground` にする |
| `className` | 余白と幅のクラス | `select` ではなく、矢印のアイコンを含む外側の要素に付く |

空の選択肢は、使う側で `<option value="">` を書かず、`placeholder` で置く。`required` のときは、空の選択肢のまま送ると、ブラウザーの検査で未入力になる。空の選択肢は選べないので、一度選んだ後に未選択へは戻せない。選ばないことを許す項目は、`placeholder` ではなく、「指定しない」のような選べる選択肢を置く。

制御するときは、まだ選んでいない値を `""` で持つ。`value` が `""` の間は、空の選択肢を出す。

ラベルとエラーは、`Input` と同じく `Field` で組にする。

```tsx
<Field id="folder" label="保存先のフォルダ" required error={folderError}>
  <Select placeholder="選択してください" value={folder} onChange={e => setFolder(e.target.value)}>
    <option value="minutes">議事録</option>
    <option value="specs">仕様書</option>
    <option value="reports">週次の報告</option>
  </Select>
</Field>
```
