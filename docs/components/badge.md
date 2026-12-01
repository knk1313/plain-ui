# バッジ

共有中や下書きのような、対象の状態を短く示す。対象の名前のそばに置く。

バッジの色は、[シナリオ](../scenario.md)の目的に照らして決める。どのバッジも、状態の色の `-surface` で塗る。目的にまだ届いていない状態（書き終えていない下書きなど）は、灰色の `inactive` で塗る。目的に届いた状態や、利用者に知らせたい状態は、`info` や `success` のような、意味に合うくくりで塗る。

バッジは状態を示すだけで、押せない。使う人が選んだ絞り込みの条件や、付けたタグは、チップ（`Chip`）で示す。チップは、押して選んだり、消すボタンで外したりできる（[チップ](./chip.md#チップ)）。

```tsx
<span className="rounded-sm bg-inactive-surface px-2 py-1 text-xs text-inactive-surface-foreground">下書き</span>
<span className="rounded-sm bg-info-surface px-2 py-1 text-xs text-info-surface-foreground">共有中</span>
```

## 禁止事項

### 目的に届いていない状態を、目的に届いた状態と同じ色で塗らない

決まり：`COMPONENTS-007`、検査：`review`

書き終えていない下書きのように、シナリオの目的にまだ届いていない状態のバッジを、`info` のような色の付いたくくりで塗らない。目的に届いた状態と同じ重さに見え、見分けにくくなる。灰色の `inactive` で塗る。

```tsx
// NG
<span className="rounded-sm bg-info-surface px-2 py-1 text-xs text-info-surface-foreground">下書き</span>

// OK
<span className="rounded-sm bg-inactive-surface px-2 py-1 text-xs text-inactive-surface-foreground">下書き</span>
```
