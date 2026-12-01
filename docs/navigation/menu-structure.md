# グループと並び順

階層は、「グループ」と「項目」の2段までにする。さらに分けたい内容は、画面の中のタブやセクションにまとめる。

子項目を持つグループは開閉だけに使い、画面へのリンクは子項目に置く。

よく使う項目を上に置く。決まった作業の流れがある場合は、その順に並べる。「設定」は末尾にまとめ、その中を対象ごとに分ける。

## 禁止事項

### 3段以上の階層にしない

決まり：`NAVIGATION-007`、検査：`review`

メニューを、グループ、項目、さらにその下の項目のように3段以上にしない。3段目にあたる内容は、画面の中のタブやセクションにする。

```tsx
// NG
<NavGroup label="設定">
  <NavGroup label="ワークスペース">
    <a href="/settings/workspace/members">メンバー</a>
  </NavGroup>
</NavGroup>

// OK：メンバーは、ワークスペースの設定の画面の中のタブにする
<NavGroup label="設定">
  <a href="/settings/workspace">ワークスペース</a>
</NavGroup>
```

### グループの名前をリンクにしない

決まり：`NAVIGATION-008`、検査：`review`

子項目を持つグループの名前を、画面へのリンクにしない。グループは開閉だけに使う。

```tsx
// NG
<NavGroup label="設定" href="/settings">…</NavGroup>

// OK
<NavGroup label="設定">
  <a href="/settings/workspace">ワークスペース</a>
  <a href="/settings/account">アカウント</a>
</NavGroup>
```

### 「設定」を途中に置かない

決まり：`NAVIGATION-009`、検査：`review`

「設定」を、ほかの項目の間に置かない。末尾にまとめる。

```tsx
// NG
<nav>
  <a href="/documents">ドキュメント</a>
  <NavGroup label="設定">…</NavGroup>
  <a href="/trash">ゴミ箱</a>
</nav>

// OK
<nav>
  <a href="/documents">ドキュメント</a>
  <a href="/trash">ゴミ箱</a>
  <NavGroup label="設定">…</NavGroup>
</nav>
```
