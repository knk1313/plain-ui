# データグリッド

表計算のように、セルを選んでその場で値を直す表は、`DataGrid` で置く。見積もりの明細や、まとめて入力する数量の表のように、いくつものセルを続けて直すときだけに使う。

読んで比べる表、行ごとに操作（開く、削除するなど）を持つ表には使わない。それらは `Table` か、それを組み合わせたデータテーブルで置く。データグリッドは、矢印キーでセルを移り、Enter キーで編集を始める操作を前提にするため、ふつうの表のようにTabキーで行のボタンやリンクへ移れない。

値は使う側で持つ。保存した値を `rows` に渡し、`onChange` で受け取った値を保存して、`rows` に戻す。部品の中に持つのは、どのセルを選んでいるかと、編集中の値だけである。値はすべて文字列で受け渡す。数値として使うときは、使う側で変換し、確かめる。

## 操作

キーボードの操作は、WAI-ARIA Authoring Practices（APG）のData Grid Patternに合わせる。

| 状態 | キー | 振る舞い |
| --- | --- | --- |
| セルを選んでいる | 矢印キー | 上下左右の隣のセルへ移る。端では止まり、反対の端へは回らない |
| セルを選んでいる | Home、End | 行の最初と最後のセルへ移る |
| セルを選んでいる | Ctrl+Home、Ctrl+End（MacではCommandも） | 表の最初と最後のセルへ移る |
| セルを選んでいる | Enter、F2 | 編集を始める。入力欄に今の値を入れ、入力の位置を末尾に置く |
| セルを選んでいる | Tab、Shift+Tab | 表の外の次（前）の要素へ移る。表はTabキーで1回だけ止まる |
| 編集している | Enter | 確定し、セルへフォーカスを戻す。値が変わっていれば `onChange` を呼ぶ |
| 編集している | Esc | 取り消し、セルへフォーカスを戻す。`onChange` は呼ばない。ダイアログの中に置いても、ダイアログは閉じない |
| 編集している | Tab、Shift+Tab | 確定し、表の外の次（前）の要素へ移る。もう一度Tabキーで表に戻ると、同じセルに止まる |

かな漢字の変換を確定する Enter キーと Esc キーでは、編集を終えない（[a11y.md](../a11y.md#かな漢字の変換中のキーを部品の操作に使わない) の A11Y-016）。マウスでは、セルを押すと選び、ダブルクリックで編集を始める。編集中に別のセルや表の外を押したときは、確定する。

Tabキーは、編集中も表の外へ移る形にした。表計算のように右のセルへ移る形にすると、セルを選んでいるときと編集しているときで、Tabキーの行き先が変わる。表はTabキーで1回だけ止まる部品（roving tabindex）であり、どちらの状態でも、Tabキーで表から出られるようにそろえる。

操作のしかたは見ただけでは分からないので、表の近くの補足の説明に書き、`aria-describedby` で結ぶ（例を参照）。

| props | 値 | 決まり |
| --- | --- | --- |
| `columns` | `DataGridColumn[]` | 列の並び。最初の列は、行の見出し（`th scope="row"`）にする |
| `rows` | `DataGridRow[]` | 行の並び。`id` で行を見分け、ほかのキーに列ごとの値を文字列で持つ |
| `onChange` | `(rowId, columnKey, value) => void` | 編集を確定したときに、値が変わっていれば呼ぶ。編集中の入力のたびには呼ばない |
| `aria-label`、`aria-labelledby` | 文字列 | 何の表かの名前。どちらか1つを必ず渡す（型で求める）。見える見出しがあれば `aria-labelledby` で結ぶ |
| `aria-describedby` | 文字列 | 操作のしかたを書いた補足の説明と結ぶ |
| `className` | 余白、幅、最大の高さのクラス | 外側の配置だけに使う。最大の高さ（`max-h-96` など）を渡すと、枠の中で縦にスクロールし、見出しの行を上端に固定する |

`DataGridColumn` の項目は、次のとおりである。

| 項目 | 値 | 決まり |
| --- | --- | --- |
| `key` | 文字列 | 列を見分ける名前。`rows` の値のキーと、`onChange` の `columnKey` に使う |
| `label` | 文字列 | 列の見出しの文言。編集中の入力欄の名前にも使う |
| `readOnly` | `true`、`false` | 編集できない列にする。セルに `aria-readonly` を付け、Enter キー、F2 キー、ダブルクリックで編集を始めない。省いたときは編集できる |
| `inputMode` | `numeric`、`decimal` など | 編集する入力欄の `inputMode`。数値の列には必ず渡す（[入力欄](./input.md) の COMPONENTS-019） |
| `className` | 揃えと幅のクラス | 列の見出しとセルの揃え（`text-right`）、短い値の `whitespace-nowrap`、折り返す列の `min-w-48` だけに使う（`Table` と同じ） |

```tsx
const [rows, setRows] = useState<DataGridRow[]>(estimate.rows);

<h2 id="estimate-title">見積もりの明細</h2>
<p id="estimate-help" className="text-sm text-muted-foreground">
  矢印キーでセルを選び、Enter キーかダブルクリックで編集します。Enter キーで確定し、Esc キーで取り消します。
</p>
<DataGrid
  aria-labelledby="estimate-title"
  aria-describedby="estimate-help"
  columns={[
    { key: "item", label: "品目", className: "min-w-48" },
    { key: "quantity", label: "数量", inputMode: "numeric", className: "whitespace-nowrap text-right" },
    { key: "unit", label: "単位", readOnly: true, className: "whitespace-nowrap" },
  ]}
  rows={rows}
  onChange={(rowId, columnKey, value) => {
    setRows(prev => prev.map(row => (row.id === rowId ? { ...row, [columnKey]: value } : row)));
    save(rowId, columnKey, value);
  }}
/>
```

## 見た目

見出しの行と行の区切りは、`Table` と同じにする（[表](./table.md)）。セルは44pxの高さで描き、編集を始めると、セルの中を入力欄（`Input`）に替える。入力欄も44pxなので、編集を始めても行の高さは変わらない。入力欄の幅はセルに合わせ、入力欄の既定の幅で列を広げない。`text-right` の列でも、入力欄の中の文字は、ほかの入力欄と同じく左に揃える。

選んでいるセルは、フォーカスの輪をセルの内側に描いて示す（`focus:ring-2 focus:ring-inset`）。表計算と同じく、マウスで押したときも、今どのセルを選んでいるかを見せるため、`focus-visible` ではなく `focus` で描く。

置き場所の幅が足りないときは、表の枠の中だけを横にスクロールする。セルへ移ると、ブラウザがそのセルを見える位置まで送るので、キーボードでもスクロールできる。セルを1つずつ直す表は、縦並びの一覧に替えられないため、[モバイルのレイアウト](../layout/mobile.md#幅が足りないときに表を横にスクロールさせない)の LAYOUT-012 が認める、表のまま保つ表として扱う。

行が多い表は、`className` で枠の最大の高さ（`max-h-96` など）を決める。枠の中で縦にもスクロールし、見出しの行は枠の上端に固定する（`sticky top-0`）。固定した見出しのセルは、下の行が透けないように見出しの面（`bg-muted`）で塗り、行の区切りの線を見出しのセルの下端に描く。上のセルへ移ったときに、そのセルが固定した見出しの行の下に隠れないように、枠に見出しの行の高さ分の `scroll-padding-top`（`scroll-pt-9`）を付ける。最初の列の固定は、まだ作っていない。

## データグリッドの作り方

ネイティブの表（`<table>`）に `role="grid"` を付けて自作し、キーボードの操作はAPGのData Grid Patternに合わせる。セルを選んで編集する表に当たるネイティブの要素はない。

| 分け方 | 内容 |
| --- | --- |
| ネイティブに任せる | 表の行と列の構造（`<th scope="col">`、`<th scope="row">`、`<td>`）。入力欄の文字の入力、変換、貼り付け（`Input`） |
| 自作する | 矢印キー、Home、End、Ctrl+Home、Ctrl+Endでのセルの移動。roving tabindexで、Tabキーで止まるのを今のセル1つにすること（編集中は入力欄だけ）。Enter、F2、ダブルクリックで編集を始め、Enterで確定、Escで取り消し、フォーカスが外れたら確定すること。変換中の Enter と Esc を無視すること。入力欄の名前を、列の見出しと行の見出しから付けること（「数量 ノートパソコン」）。`aria-readonly` |
| 作らない | 仮想化（見えている行だけを描くこと）、PageUp と PageDown での移動、複数のセルの選択、コピーと貼り付けの範囲の操作、文字キーを押しただけで編集を始めること、列の並べ替えと幅の変更、行の追加と削除、入力の検証の表示 |

最初の列を行の見出しにするのは、別の列へ移ったときも、どの行のセルかを読み上げで伝えるためである。入力欄にも、列の見出しと行の見出しを `aria-labelledby` で結び、名前を付ける。

キーを押したときは、部品の中の「今のセル」ではなく、フォーカスのあるセルから移る。押したセルを今のセルにする処理と、キーの処理の順が入れ替わっても、別のセルから移らないようにするためである。

## 禁止事項

### 読んで比べる表にデータグリッドを使わない

決まり：`COMPONENTS-055`、検査：`review`

読んで比べる表や、行ごとに開く、削除するなどの操作を持つ表を、`DataGrid` で作らない。セルを1つずつ矢印キーで移ることになり、Tabキーで行の操作へ移れず、読むだけの利用者の手間が増える。`Table` か、それを組み合わせたデータテーブルで作る。

```tsx
// NG：ドキュメントの一覧を、編集しないのにデータグリッドで出す
<DataGrid aria-label="ドキュメント" columns={documentColumns} rows={documents} onChange={() => {}} />

// OK
<Table>…</Table>
```

### 確定した値を表に戻し忘れない

決まり：`COMPONENTS-056`、検査：`review`

`onChange` で受け取った値を、保存するだけで `rows` に戻さないままにしない。確定したセルが元の値に戻って見え、直せなかったと思わせる。受け取った値をすぐに `rows` に戻し、保存に失敗したときは元の値に戻して、理由を知らせる（[interaction/result.md](../interaction/result.md)）。

```tsx
// NG：保存するだけで、rows は前の値のまま
<DataGrid aria-label="見積もりの明細" columns={columns} rows={rows} onChange={(rowId, key, value) => save(rowId, key, value)} />

// OK
<DataGrid
  aria-label="見積もりの明細"
  columns={columns}
  rows={rows}
  onChange={(rowId, key, value) => {
    setRows(prev => prev.map(row => (row.id === rowId ? { ...row, [key]: value } : row)));
    save(rowId, key, value);
  }}
/>
```
