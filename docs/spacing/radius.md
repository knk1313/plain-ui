# 角の丸み

角の丸みは、基準の値 `--radius` から決めた3段階から選ぶ。`--radius` は8px（`0.5rem`）とする。

| Tailwindクラス | 値 | `--radius` が8pxのとき |
| --- | --- | --- |
| `rounded-lg` | `var(--radius)` | 8px |
| `rounded-md` | `calc(var(--radius) - 2px)` | 6px |
| `rounded-sm` | `calc(var(--radius) - 4px)` | 4px |

部品ごとに、使う角の丸みを次のように決める。

| 部品 | Tailwindクラス |
| --- | --- |
| カード、パネル、ダイアログ、ポップオーバー、ドロップダウン | `rounded-lg` |
| ボタン、入力欄、セレクト、メニューの項目、タブ、チップ | `rounded-md` |
| バッジ、チェックボックス、ツールチップ、コード、チップの外すボタン | `rounded-sm` |
| アバター、ステータスドット、スイッチの溝とつまみ、ラジオボタン、プログレスの棒、手順の番号 | `rounded-full` |

内側に入れる部品は、外側の部品より小さい角の丸みにする。カード（`rounded-lg`）の中のボタンは `rounded-md` にする。

チップは、バッジ（`rounded-sm`）と同じくらいの小ささだが、押して外せる操作の部品なので、ボタンと同じ `rounded-md` にする。角の丸みでも、押せないバッジと見分けられるようにするためである。中の外すボタンは、1段小さい `rounded-sm` にする。

## 禁止事項

### 決まった段階の外の角の丸みを使わない

決まり：`SPACING-004`、検査：`lint:spacing`

`rounded-[10px]`、`rounded-[6px]` のような任意値や、`rounded-xl`、`rounded-2xl`、`rounded` のような3段階と `rounded-full` のほかの角の丸みを使わない。部品の表から選ぶ。

```tsx
// NG：任意値
<div className="rounded-[10px] border bg-card">…</div>
<button className="rounded-[6px]">保存する</button>

// NG：決まった段階の外の値
<div className="rounded-xl border bg-card">…</div>
<span className="rounded">共有中</span>

// OK
<div className="rounded-lg border bg-card">…</div>
<button className="rounded-md">保存する</button>
<span className="rounded-sm">共有中</span>
```
