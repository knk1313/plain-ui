# コントラスト

値はWCAG 2.2のAAを満たすように決める。

| 組 | 必要な比 |
| --- | --- |
| 文字と、その下の面 | 4.5:1以上 |
| `primary-icon` と、`primary`、`*-solid` | 3:1以上 |
| `icon`、`accent-icon`、`*-icon`、`input`、`ring` と、隣の面 | 3:1以上 |

比は、白黒（`mono`）と、アクセントのすべての色について、ライトモードとダークモードの両方で確かめる。`pnpm check:tokens` が、すべての組み合わせを測る。

大きな文字（24px以上、または太字で18.67px以上）は、3:1以上でよい。

無効（`disabled`）の部品、飾りだけの文字、ロゴは、比の対象から外す。

文字の色を指定するときは、その文字が置かれる面の色も、自分か親の要素で必ず指定する。ブラウザの既定の背景に頼らない。

色だけで情報を区別しない。特に赤と緑は見分けにくい人が多いため、状態には記号や文言を添える。

## 禁止事項

### 前景色を一律に白にしない

決まり：`COLOR-005`、検査：`review`

色の付いた面の上の文字とアイコンを、まとめて白にしない。面ごとに組になる `-foreground` を選ぶ。白を使うのは、`primary` の上の文字とアイコン、`bg-*-solid` の上のアイコンだけにする。

```tsx
// NG
<span className="bg-warning-surface text-primary-foreground">容量が残りわずか</span>

// OK
<span className="bg-warning-surface text-warning-surface-foreground">容量が残りわずか</span>
```

### 不透明度で文字を薄くしない

決まり：`COLOR-010`、検査：`lint:colors`

`text-foreground/60` のように、不透明度で薄い文字を作らない。下の面によって比が変わり、コントラストを保証できない。補助的な文字には `text-muted-foreground` を使う。

```tsx
// NG
<p className="text-foreground/60">更新日：2026年11月24日</p>

// OK
<p className="text-xs text-muted-foreground">更新日：2026年11月24日</p>
```

### すりガラス風の半透明の面を使わない

決まり：`COLOR-011`、検査：`lint:colors`

`bg-white/10 backdrop-blur` のような、下が透けて見える面を使わない。下にあるものによって、上の文字の読みやすさが変わる。面には `bg-card` や `bg-popover` を使う。

```tsx
// NG
<div className="bg-white/10 backdrop-blur-md">…</div>

// OK
<div className="bg-popover text-popover-foreground">…</div>
```

### 状態を色だけで示さない

決まり：`COLOR-013`、検査：`review`

バッジや状態の表示を、色だけで示さない。文言か記号でも伝える。

```tsx
// NG
<span className="size-2 rounded-full bg-success-solid" />

// OK
<span className="inline-flex items-center gap-2">
  <span className="size-2 rounded-full bg-success-solid" />
  アップロード済み
</span>
```
