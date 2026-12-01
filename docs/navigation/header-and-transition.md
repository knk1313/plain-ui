# ヘッダーと画面の移動

ヘッダーには、通知やユーザーメニューのような共通の機能を置く。ドキュメントの作成や編集のような、その画面だけの操作は本文に置く。読み込み中も、ヘッダーの高さと、戻る操作の位置を変えない。

共有したり、あとで開き直したりする詳細には、URLを持つページを使う。今の画面の一部を編集し、保存した後に同じ場所へ戻る操作には、ダイアログを使う。

画面の幅が768px以上（`md`）では、メニューを常に表示する。項目は畳まずに名前つきで出し、アイコンだけの細い帯にはしない。768px未満では、メニューをボタンで開く形にしてよい。ボタンで開くメニューを、左から出すドロワーで作る例は、[コンポーネント](../components/drawer.md)の「ドロワー」に書く。

画面の左に置くメニューの区画は、[サイドバー](../components/sidebar.md)（`Sidebar`）で作る。768px未満のメニューは、`Header` のボタンからでも、`Sidebar` のボタンからでも、左から出すドロワーで開く。開くボタンを `Header` と `Sidebar` のどちらに持たせるかは、サイドバーのドキュメントの「Header との使い分け」に書く。

## 禁止事項

### 画面だけの操作をヘッダーに置かない

決まり：`NAVIGATION-013`、検査：`review`

ドキュメントの作成や編集のような、その画面だけの操作をヘッダーに置かない。本文に置く。

```tsx
// NG
<header>
  <Button variant="primary">ドキュメントを作成する</Button>
</header>

// OK
<header>
  <Button variant="ghost" size="icon" aria-label="通知"><BellIcon aria-hidden="true" className="size-4" /></Button>
</header>
<main>
  <Button variant="primary">ドキュメントを作成する</Button>
</main>
```

### 共有する詳細をダイアログにしない

決まり：`NAVIGATION-015`、検査：`review`

共有したり、あとで開き直したりする詳細を、URLのないダイアログで開かない。URLを持つページにする。

```tsx
// NG
<button onClick={() => openDialog(<DocumentDetail id={id} />)}>週次の定例の議事録</button>

// OK
<a href={`/documents/${id}`}>週次の定例の議事録</a>
```

### 広い画面でメニューを隠さない

決まり：`NAVIGATION-016`、検査：`review`

画面の幅が768px以上（`md`）で、メニューをボタンの中に隠さない。常に表示する。

```tsx
// NG：どの幅でも、メニューをボタンで開く
<Button variant="ghost" size="icon" aria-label="メニューを開く"><MenuIcon aria-hidden="true" className="size-4" /></Button>

// OK：768px以上では常に表示する
<nav className="hidden md:block">…</nav>
<div className="md:hidden">
  <Button variant="ghost" size="icon" aria-label="メニューを開く"><MenuIcon aria-hidden="true" className="size-4" /></Button>
</div>
```

### 広い画面で、メニューをアイコンだけの細い帯に畳まない

決まり：`NAVIGATION-018`、検査：`review`

画面の幅が768px以上（`md`）で、メニューを、名前を隠してアイコンだけを並べた細い帯に畳まない。畳む操作も置かない。名前がツールチップでしか分からず、アイコンを文字と組み合わせる決まり（[コンポーネント](../components.md)の「操作と入力」）とぶつかる。項目は、いつも名前つきで出す。

```tsx
// NG：アイコンだけの帯に畳み、名前はツールチップで出す
<nav aria-label="メニュー" className={collapsed ? "w-14" : "w-60"}>
  <Tooltip content="ドキュメント"><a href="/documents" aria-label="ドキュメント"><FileIcon aria-hidden="true" className="size-4" /></a></Tooltip>
</nav>
<Button variant="ghost" size="icon" aria-label="メニューを畳む" onClick={toggle}>…</Button>

// OK：名前つきの項目をいつも出す
<Sidebar>
  <NavLink href="/documents">ドキュメント</NavLink>
</Sidebar>
```
