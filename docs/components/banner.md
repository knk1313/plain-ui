# バナー

画面や区画に関わる注意、エラー、お知らせを、その文脈の中で伝える。画面の上部か、関係する区画の上に置き、状態の色の `-surface` で塗る。

```tsx
<div role="status" className="flex items-start gap-2 rounded-md bg-warning-surface p-4 text-warning-surface-foreground">
  <span className="flex h-lh items-center"><TriangleAlertIcon className="size-4 text-warning-surface-icon" /></span>
  <p>容量が残りわずかです。不要なドキュメントをゴミ箱に移動してください。</p>
</div>
```
