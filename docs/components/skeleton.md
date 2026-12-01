# スケルトン

内容の読み込み中に、読み込んだ後と同じ配置を保つ。読み込んだ後の一覧と同じ並びで、`Skeleton` を並べる。`Skeleton` は `bg-muted` の面を描き、読み上げからは外す。大きさ（`h-4 w-48` のような高さと幅）は `className` で渡す。読み込み中であることは、親の `aria-busy` で伝える。

```tsx
<ul aria-busy="true" className="space-y-2">
  <li><Skeleton className="h-4 w-48" /></li>
  <li><Skeleton className="h-4 w-64" /></li>
  <li><Skeleton className="h-4 w-40" /></li>
</ul>
```

## 禁止事項

### 読み込み中に配置を崩さない

決まり：`COMPONENTS-010`、検査：`review`

内容の読み込み中に、画面の真ん中にスピナーだけを出さない。読み込んだ後と同じ配置のスケルトンを出す。

```tsx
// NG
{loading ? <Spinner /> : <DocumentList />}

// OK
{loading ? <DocumentListSkeleton /> : <DocumentList />}
```
