# スケルトン

内容の読み込み中に、読み込んだ後と同じ配置を保つ。読み込んだ後の一覧と同じ並びで、`bg-muted` の面を並べる。

```tsx
<ul aria-busy="true" className="space-y-2">
  <li className="h-4 w-48 rounded-sm bg-muted" />
  <li className="h-4 w-64 rounded-sm bg-muted" />
  <li className="h-4 w-40 rounded-sm bg-muted" />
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
