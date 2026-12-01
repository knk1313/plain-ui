# 本文の中のリンク

本文の中の文字のリンクは、`TextLink` で置く。`interactive` の色、下線、訪問済みの色を付ける（[color/state.md](../color/state.md#本文の中のリンクを色だけで区別しない) の「本文の中のリンクを色だけで区別しない」）。文字の大きさは周りの本文に合わせる。ナビゲーション、ボタンの形のリンク、カード全体のリンク、一覧のリンクには使わない。

外部のサイトへのリンクには `external` を付ける。新しいタブで開き、文言の後ろに印のアイコンを付け、読み上げでは「（新しいタブで開く）」と伝える。ルーターのリンクを使うときは、`LinkButton` と同じく `asChild` を付ける。

| props | 値 | 決まり |
| --- | --- | --- |
| `href` | 文字列 | 移動先のURL。`asChild` のときは書かず、子の要素に渡す |
| `external` | `true` | 外部のサイトへのリンクに付ける。`target` と `rel` は部品が付ける |
| `asChild` | `true` | 子の要素1つに、見た目と props を渡す。子の要素は `<a>` を出すものにする |

```tsx
<p>リンクを知っている人も閲覧できます。<TextLink href="/help/share">共有の設定について</TextLink>を確かめてください。</p>
<p>アイコンは<TextLink href="https://lucide.dev/" external>Lucideのアイコンの一覧</TextLink>から選ぶ。</p>
<p>消したドキュメントは<TextLink asChild><Link href="/trash">ゴミ箱</Link></TextLink>から戻せます。</p>
```
