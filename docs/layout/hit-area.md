# 押せる範囲

ボタンとリンクは、見た目の大きさとは別に、押せる範囲を決める。ボタン、行の操作、アイコンだけのボタンのように単独で押す要素は、押せる範囲を44×44px（`size-11`）以上にする。アイコンの見た目は小さくても、周りの余白を含めて押せるようにする。WCAG 2.2 AAの24pxは、どうしても44pxを取れない場合の下限とする。

表の行のように、44pxの枠を置くと並びが高くなる場所に置く部品（`Button` の `sm`、`Checkbox`）は、見た目の大きさで並べ、押せる範囲だけを見えない領域（`::after` や、透明に広げた `input`）で44pxに広げる。

## 禁止事項

### アイコンだけのボタンを小さくしない

決まり：`LAYOUT-018`、検査：`review`

アイコンだけのボタンの押せる範囲を、アイコンの大きさに合わせて小さくしない。`size="icon"` のボタンを使い、押せる範囲を `size-11` にする。

```tsx
// NG
<button aria-label="ドキュメントを共有する" className="size-4">
  <ShareIcon className="size-4" />
</button>

// OK
<Button variant="ghost" size="icon" aria-label="ドキュメントを共有する">
  <ShareIcon className="size-4" />
</Button>
```

### 押せる要素どうしを詰めすぎない

決まり：`LAYOUT-031`、検査：`review`

ボタンやリンクのように押せる要素どうしを、間をあけずに並べない。押し間違える。間は `gap-2`（8px）以上にする。

```tsx
// NG
<div className="flex">
  <button>キャンセル</button>
  <button>保存する</button>
</div>

// OK
<div className="flex gap-2">
  <button>キャンセル</button>
  <button>保存する</button>
</div>
```
