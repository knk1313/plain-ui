# 区切り線

区切り線は `Separator` で引く。`border-t` や `border-l` を画面ごとに書かない。ネイティブの `hr` で描き、色は `border` のトークン、太さは1pxにする。

既定は飾りの線にし、読み上げから外す（`aria-hidden="true"`）。見出しのない2つのまとまりの境目のように、区切りがあることを読み上げでも伝えたいときだけ、`decorative={false}` にして `role="separator"`（`hr` の暗黙の役割）として伝える。見出しやリストで区切りが伝わっているときは、飾りのままにする。

| props | 値 | 決まり |
| --- | --- | --- |
| `orientation` | `horizontal`、`vertical` | 省いたときは `horizontal`。`vertical` は、横に並べた項目（`flex` の行）の間に置き、行の高さに伸ばす |
| `decorative` | `true`、`false` | 省いたときは `true` で、読み上げから外す。`false` にすると `role="separator"` として伝え、`vertical` のときは `aria-orientation="vertical"` を付ける |
| `className` | 余白のクラス | `my-4`、`mx-2` のような外側の配置だけに使う。色や太さは上書きしない |

```tsx
<section>…</section>
<Separator className="my-6" />
<section>…</section>

<div className="flex items-center gap-4 text-sm text-muted-foreground">
  <span>更新日 2026年11月30日</span>
  <Separator orientation="vertical" />
  <span>作成者 山田</span>
</div>
```
