# 動き

動きは、状態の変化を分かりやすくするときだけに使う。動きだけで状態を伝えず、文言か表示の変化でも分かるようにする。長さは150〜200ms（`duration-150`、`duration-200`）にし、動かすのは不透明度と位置（`transition-opacity`、`transition-transform`）だけにする。

処理中を示すスピナーの回転と、値なしのプログレスの明滅だけは例外で、処理が終わるまで続けてよい（`animate-spin`、`animate-pulse`）。

利用者がOSで動きを減らす設定にしている場合は、動きを止める（`motion-reduce:transition-none`、スピナーと値なしのプログレスは `motion-reduce:animate-none`）。

## 禁止事項

### 長く派手な動きを付けない

決まり：`INTERACTION-011`、検査：`lint:interaction`

`transition-all duration-500` のような長い動きや、`animate-bounce` のような目を引く動き、ページを開いたときのフェードインを付けない。150〜200msで、不透明度か位置だけを動かす。

```tsx
// NG
<section className="animate-in fade-in slide-in-from-bottom-8 duration-700">…</section>
<button className="transition-all duration-500">保存する</button>

// OK：出るときだけ、不透明度を150msで変える。動きを減らす設定では動かさない（Toast と同じ）
<div className="transition-opacity duration-150 starting:opacity-0 motion-reduce:transition-none">…</div>
```

### 動きを減らす設定を無視しない

決まり：`INTERACTION-012`、検査：`lint:interaction`

OSで動きを減らす設定にしている利用者にも、同じ動きを見せない。`motion-reduce:` で動きを止める。

```tsx
// NG
<div className="transition-transform duration-200">…</div>

// OK
<div className="transition-transform duration-200 motion-reduce:transition-none">…</div>
```
