# 画像ローダー

画像ローダーは、AIに頼んだ画像を生成している間に、生成した後の画像の場所に置く表示である。`ImageLoader` で置く。生成した後の画像と同じ大きさの[スケルトン](./skeleton.md)の面の上に、「画像を生成しています」の文言と、進んだ割合を示す[プログレス](./progress.md)を重ねる。

`ReplyLoader`（スピナーと文言）だけでは足りない。画像は文より生成に時間がかかり、何割進んだかが分かると待てるためである。また、生成した後と同じ大きさの面を置いて、画像が出たときに配置を崩さない（COMPONENTS-010、COMPONENTS-124）。

進んだ割合は `progress` に0〜100で渡す。割合がまだ分からない間は省き、値なしのプログレスにする（[部品の使い分け](./choosing.md)の「処理中の示し方の使い分け」）。値なしのプログレスの明滅は、動きを減らす設定では止まる。スケルトンの面は自分では動かさない。明滅や光の流れる動きを付けない（COMPONENTS-125）。

文言とプログレスは、背景の色（`bg-background`）の面に載せる。プログレスの溝（`bg-muted`）を、スケルトンの面と見分けられるようにするためである。見える文言はプログレスの名前（`aria-label`）にし、見える文言は読み上げから外して、1回だけ読ませる。生成が終わったら、`ImageLoader` を、代わりの文（`alt`）を付けた画像に置き換える。生成に失敗したら、同じ大きさの[画像の生成のエラー](./image-error.md)（`ImageError`）に置き換える（COMPONENTS-128）。

| props | 値 | 決まり |
| --- | --- | --- |
| `progress` | 0〜100 の数値 | 進んだ割合。まだ分からない間は省く |
| `label` | 文字列 | 進行中の文言。プログレスの名前にもなる。省いたときは「画像を生成しています」。並べて生成するときは「2枚目の画像を生成しています」のように見分けられる文言にする |
| `className` | 大きさと外側の配置のクラス | 生成する画像と同じ大きさ（`aspect-square w-64` など）を渡す。`Skeleton` と同じく、大きさを渡してよい |

```tsx
{image ? (
  <img src={image.url} alt={image.alt} className="aspect-square w-64 rounded-sm" />
) : (
  <ImageLoader progress={progress} className="aspect-square w-64" />
)}
```

## 禁止事項

### 生成中の画像の場所を、スピナーだけで示さない

決まり：`COMPONENTS-124`、検査：`review`

生成中の画像の場所に、スピナーだけを置かない。画像が出たときに配置が大きく動き、何割進んだかも分からない。生成した後と同じ大きさの `ImageLoader` を置き、進んだ割合を示す。

```tsx
// NG
{image ? <img src={image.url} alt={image.alt} /> : <Spinner />}

// OK
{image ? <img src={image.url} alt={image.alt} className="aspect-square w-64" /> : <ImageLoader progress={progress} className="aspect-square w-64" />}
```

### 生成中の面を明滅させない

決まり：`COMPONENTS-125`、検査：`review`

スケルトンの面に、`animate-pulse` や光の流れる動きを付けない。生成は数十秒続くことがあり、その間ずっと動きが目に入る。動きの例外は、値なしのプログレスの明滅とスピナーだけである（[interaction/motion.md](../interaction/motion.md) の「動き」）。進んでいることは、割合と文言で示す。

```tsx
// NG
<Skeleton className="aspect-square w-64 animate-pulse" />

// OK
<ImageLoader progress={progress} className="aspect-square w-64" />
```
