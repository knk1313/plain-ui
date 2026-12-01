# 段階

余白と間隔は、次の5段階から選ぶ。

| 段階 | Tailwindクラス | 値 |
| --- | --- | --- |
| XS | `gap-1`、`p-1`、`space-y-1` | 4px |
| S | `gap-2`、`p-2`、`space-y-2` | 8px |
| M | `gap-4`、`p-4`、`space-y-4` | 16px |
| L | `gap-6`、`p-6`、`space-y-6` | 24px |
| LL | `gap-8`、`py-8`、`space-y-8` | 32px |

迷ったらMにする。本文の段落の間も、文字の大きさにかかわらずMにする。

画面の端に固定する要素のセーフエリアの余白（`env(safe-area-inset-*)`）だけは、5段階の外の値として、任意値で書いてよい。

`px-*`、`gap-x-*`、`space-x-*` などの向きのあるクラスも、同じ段階の数字（1、2、4、6、8）だけを使う。

## 禁止事項

### 段階の外の値を使わない

決まり：`SPACING-001`、検査：`lint:spacing`

`p-[13px]`、`gap-[10px]`、`mt-[18px]` のような任意値や、`p-3`、`gap-5` のような5段階の間の値、`gap-12`、`py-16` のような32pxを超える余白を使わない。表の5段階から選ぶ。

```tsx
// NG：任意値
<div className="p-[13px]">…</div>
<div className="flex gap-[10px]">…</div>
<p className="mt-[18px]">…</p>

// NG：5段階の間の値
<div className="p-3">…</div>
<div className="flex gap-5">…</div>

// NG：32pxを超える余白
<div className="grid gap-12">…</div>
<section className="py-16">…</section>

// OK
<div className="p-4">…</div>
<div className="flex gap-2">…</div>
<div className="grid gap-8">…</div>
<section className="py-8">…</section>
```

### 子要素に余白を配って間隔を作らない

決まり：`SPACING-002`、検査：なし（lint の予定）

子要素に `mt-*` や `mb-*` を付けて、間隔を作らない。間隔は、親要素の `space-y-*` か `gap-*` で作る。

```tsx
// NG
<div>
  <p className="mb-4">週次の定例の議事録</p>
  <p className="mb-4">デザインの方針</p>
</div>

// OK
<div className="space-y-4">
  <p>週次の定例の議事録</p>
  <p>デザインの方針</p>
</div>
```

### 負の余白でずれを直さない

決まり：`SPACING-003`、検査：`lint:spacing`

`-mt-2` のような負の余白で、レイアウトのずれを補正しない。ずれの元になっている余白の付け方を直す。

```tsx
// NG
<h2 className="-mt-2">最近のドキュメント</h2>

// OK：ずれの元になっていた親の余白を直す
<section className="space-y-4">
  <h2>最近のドキュメント</h2>
</section>
```
