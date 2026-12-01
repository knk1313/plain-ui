# 空の状態

取得は成功したが、表示する項目が0件のときに使う。状況の文と、次の操作のボタンを組で置く。

次の操作がないとき（通知センターの0件など）は、`actionLabel` と `onAction` を省き、状況の文だけを出す（[writing/error-and-empty.md](../writing/error-and-empty.md) の「エラーと空の状態」の「次の操作があるなら、その場に置く」）。

| props | 値 | 決まり |
| --- | --- | --- |
| `message` | 文字列 | 状況の文 |
| `actionLabel` | 文字列 | 次の操作のボタンの文言。`onAction` と組で渡し、どちらかを省くとボタンを出さない |
| `onAction` | `() => void` | 次の操作のボタンを押したときに呼ぶ |
| `className` | 余白と幅のクラス | 外側の配置だけに使う |

```tsx
<EmptyState message="まだドキュメントがありません。" actionLabel="ドキュメントを作成する" onAction={create} />
<EmptyState message="まだ通知はありません。" />
```
