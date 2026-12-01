# バナー

画面や区画に関わる注意、エラー、お知らせを、その文脈の中で伝える。画面の上部か、関係する区画の上に置き、状態の色の `-surface` で塗る。

アイコンと文の並べ方は、入力のエラー（[FieldError](./field.md)）と同じにする。アイコンは幅20px（`w-5`）、高さ1行（`h-lh`）の枠に入れて左に寄せ、複数行の文の1行目に揃える。アイコンと文の間は `gap-2` 空ける（`lib/icon-message.tsx` で共通にしてある）。

```tsx
<Banner variant="warning">
  <p>容量が残りわずかです。不要なドキュメントをゴミ箱に移動してください。</p>
</Banner>

// 描かれる形
<div role="status" className="flex items-start gap-2 rounded-md bg-warning-surface p-4 text-sm leading-relaxed text-warning-surface-foreground">
  <span className="flex h-lh w-5 shrink-0 items-center justify-start"><TriangleAlertIcon className="size-4 text-warning-surface-icon" /></span>
  <div className="space-y-4">
    <p>容量が残りわずかです。不要なドキュメントをゴミ箱に移動してください。</p>
  </div>
</div>
```
