# ナビゲーション

このドキュメントでは、メニュー、パンくずリスト、ヘッダー、画面の移動を決める。

メニューは、利用者が探す対象を軸に組む。「ドキュメント」「フォルダ」「ゴミ箱」のように、項目名は対象が分かる短い名詞句にする。

## メニュー項目

同じ対象への入口は、1つにまとめる。「ドキュメントを作成する」のような操作は、対象の画面にボタンとして置く。「一覧」「カレンダー」のような表示の形式は、画面の中で切り替える。

メニューの定義は1か所に置いて共通にし、権限に応じて項目の見せ方を切り替える。権限のない項目は、画面の中の操作と同じ基準（[interaction/permissions.md](./interaction/permissions.md)の「権限と状態による出し分け」）で、その人が権限を得られる見込みがあるかによって分ける。

- **見込みがある**（管理者に依頼すれば得られる、プランを変えれば使えるなど）：項目を押せなくして、押せない理由と権限の得方を、項目のすぐ下に書く。`NavLink` の `disabled` で押せなくし、`description` に理由と権限の得方を書く。押せない項目は、リンク（`href`）を外し、`role="link"` と `aria-disabled="true"` を付け、名前だけを `opacity-50` で薄くし、`cursor-not-allowed` で示す。Tabキーでは止まり、押しても移動しない。理由の文は、ボタンの押せない理由と同じく `text-sm text-muted-foreground` で書き（[interaction/states.md](./interaction/states.md)の押せない状態）、`aria-describedby` で項目から指す
- **見込みがない**：項目を表示しない

```tsx
<NavLink href="/templates/manage" disabled description="管理者の権限が必要です。ワークスペースの管理者に依頼してください。">
  テンプレートの管理
</NavLink>
```

自分の作業と全体の管理で仕事が分かれる場合は、入口を分けてよい。「テンプレート」「テンプレートの管理」のように対象の名前をそろえ、近くに置く。

## グループと並び順

階層は、「グループ」と「項目」の2段までにする。さらに分けたい内容は、画面の中のタブやセクションにまとめる。

子項目を持つグループは開閉だけに使い、画面へのリンクは子項目に置く。

よく使う項目を上に置く。決まった作業の流れがある場合は、その順に並べる。「設定」は末尾にまとめ、その中を対象ごとに分ける。

## 現在地と戻り先

現在地は、ページの見出し（`h1`）とメニューの選択状態の2か所で示す。ヘッダーなど、ほかの場所でページ名を繰り返さない。詳細の画面でも、所属するメニュー項目を選択状態にする。選択状態は、色に加えて、文字の太さかマーカーでも示す。

パンくずリストは、ページの階層に沿って表示する。同じページは、どこから開いても同じ階層を示す。開閉だけに使うグループの名前は、パンくずリストに入れない。

下層の画面に「戻る」を置く場合は、「ドキュメントの一覧に戻る」のように戻り先を書く。パンくずリストと同じ行き先を、本文で繰り返す必要はない。

## ヘッダーと画面の移動

ヘッダーには、通知やユーザーメニューのような共通の機能を置く。ドキュメントの作成や編集のような、その画面だけの操作は本文に置く。読み込み中も、ヘッダーの高さと、戻る操作の位置を変えない。

共有したり、あとで開き直したりする詳細には、URLを持つページを使う。今の画面の一部を編集し、保存した後に同じ場所へ戻る操作には、ダイアログを使う。

画面の幅が768px以上（`md`）では、メニューを常に表示する。項目は畳まずに名前つきで出し、アイコンだけの細い帯にはしない。768px未満では、メニューをボタンで開く形にしてよい。ボタンで開くメニューを、左から出すドロワーで作る例は、[コンポーネント](./components/drawer.md)の「ドロワー」に書く。

画面の左に置くメニューの区画は、[サイドバー](./components/sidebar.md)（`Sidebar`）で作る。768px未満のメニューは、`Header` のボタンからでも、`Sidebar` のボタンからでも、左から出すドロワーで開く。開くボタンを `Header` と `Sidebar` のどちらに持たせるかは、サイドバーのドキュメントの「Header との使い分け」に書く。

## 禁止事項

### 同じ対象への入口を複数置かない

決まり：`NAVIGATION-001`、検査：`review`

同じ対象に、表示の形式や操作ごとのメニュー項目を作らない。入口を1つにまとめ、表示の形式は画面の中で切り替える。

```tsx
// NG
<nav>
  <a href="/documents">ドキュメント</a>
  <a href="/documents/calendar">ドキュメントのカレンダー</a>
  <a href="/documents/recent">最近のドキュメント</a>
</nav>

// OK
<nav>
  <a href="/documents">ドキュメント</a>
</nav>
```

### 操作をメニュー項目にしない

決まり：`NAVIGATION-002`、検査：`review`

「ドキュメントを作成する」「アップロードする」のような操作を、メニュー項目にしない。対象の画面に、ボタンとして置く。

```tsx
// NG
<nav>
  <a href="/documents">ドキュメント</a>
  <a href="/documents/new">ドキュメントを作成</a>
</nav>

// OK：ドキュメントの画面に置く
<button>ドキュメントを作成する</button>
```

### 項目名をあいまいな言葉にしない

決まり：`NAVIGATION-003`、検査：`review`

「ハブ」「インサイト」「スペース」のような、何があるか分からない言葉を項目名にしない。対象が分かる名詞句にする。

```tsx
// NG
<a href="/hub">ハブ</a>
<a href="/insights">インサイト</a>

// OK
<a href="/documents">ドキュメント</a>
<a href="/trash">ゴミ箱</a>
```

### 項目に絵文字や色の違うアイコンを付けない

決まり：`NAVIGATION-004`、検査：`review`

メニュー項目ごとに、絵文字や色の違うアイコンを付けない。アイコンを付けるなら、すべての項目で同じ色にする。

```tsx
// NG
<a href="/documents">📄 ドキュメント</a>
<a href="/trash"><TrashIcon aria-hidden="true" className="text-danger-icon" />ゴミ箱</a>

// OK
<a href="/documents"><FileIcon aria-hidden="true" className="text-icon" />ドキュメント</a>
<a href="/trash"><TrashIcon aria-hidden="true" className="text-icon" />ゴミ箱</a>
```

### メニューを画面ごとに定義しない

決まり：`NAVIGATION-005`、検査：`review`

メニューの項目を、画面ごとに書かない。定義を1か所に置き、権限に応じて表示を切り替える。

```tsx
// NG：画面ごとに項目を並べる
<nav>
  <a href="/documents">ドキュメント</a>
  <a href="/trash">ゴミ箱</a>
</nav>

// OK：constants/navigation.ts
export const NAV_ITEMS = [
  { href: "/documents", label: "ドキュメント" },
  { href: "/templates", label: "テンプレート" },
  { href: "/templates/manage", label: "テンプレートの管理", permission: "admin", howToGet: "管理者の権限が必要です。ワークスペースの管理者に依頼してください。" },
  { href: "/billing", label: "請求", permission: "owner" },
  { href: "/trash", label: "ゴミ箱" },
] as const;

// OK：権限の得方（howToGet）のある項目は押せなくして見せ、得方のない項目は表示しない
NAV_ITEMS.filter(item => !item.permission || can(item.permission) || item.howToGet)
```

### 権限のない項目を、押せるまま表示しない

決まり：`NAVIGATION-006`、検査：`review`

権限のない項目を押せるまま表示して、開いた後に「権限がありません」と伝えない。権限を得られる見込みがあるなら、押せなくして、押せない理由と権限の得方を項目のすぐ下に書く。見込みがないなら、表示しない。

```tsx
// NG
<a href="/templates/manage">テンプレートの管理</a>
// 開くと「権限がありません。」と表示される

// OK：見込みがあるなら、押せなくして、理由と権限の得方を書く
<NavLink href="/templates/manage" disabled description="管理者の権限が必要です。ワークスペースの管理者に依頼してください。">
  テンプレートの管理
</NavLink>

// OK：見込みがないなら、表示しない
{can("owner") && <a href="/billing">請求</a>}
```

### 権限を得られる項目を、隠したり理由なしで押せなくしたりしない

決まり：`NAVIGATION-017`、検査：`review`

管理者に依頼すれば得られるなど、権限を得られる見込みのある項目を、隠したり、理由を書かずに押せなくしたりしない。利用者は、その画面があることも、どうすれば開けるかも分からない。画面の中の操作の決まり（[interaction/permissions.md](./interaction/permissions.md)の `INTERACTION-009`）と同じ基準にそろえる。

```tsx
// NG：管理者に依頼すれば開けるのに、隠す
{can("admin") && <a href="/templates/manage">テンプレートの管理</a>}

// NG：理由と権限の得方を書かずに押せなくする
<NavLink href="/templates/manage" disabled>テンプレートの管理</NavLink>

// OK
<NavLink href="/templates/manage" disabled description="管理者の権限が必要です。ワークスペースの管理者に依頼してください。">
  テンプレートの管理
</NavLink>
```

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

### 選択状態を色だけで示さない

決まり：`NAVIGATION-010`、検査：`review`

メニューの選択状態を、色だけで示さない。文字の太さかマーカーも変え、`aria-current="page"` を付ける。

```tsx
// NG
<a href="/documents" className="bg-accent">ドキュメント</a>

// OK
<a href="/documents" aria-current="page" className="bg-accent text-accent-foreground font-semibold">ドキュメント</a>
```

### パンくずリストに開閉だけのグループを入れない

決まり：`NAVIGATION-011`、検査：`review`

パンくずリストに、開閉だけに使うグループの名前を入れない。開いた先の画面のない項目は、たどれない。

```tsx
// NG
<nav aria-label="パンくずリスト">設定 / ワークスペース / メンバーの招待</nav>

// OK
<nav aria-label="パンくずリスト">ワークスペース / メンバーの招待</nav>
```

### 行き先の分からない「戻る」を置かない

決まり：`NAVIGATION-012`、検査：`review`

「戻る」だけのボタンや、ブラウザの履歴に頼る戻る操作を置かない。戻り先を書いたリンクにする。

```tsx
// NG
<button onClick={() => history.back()}>戻る</button>

// OK
<a href="/documents">ドキュメントの一覧に戻る</a>
```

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

### ページ名を3か所以上で繰り返さない

決まり：`NAVIGATION-014`、検査：`review`

メニューの選択状態とページの見出しに加えて、ヘッダーにもページ名を出さない。同じ名前が並ぶと、どこを見ればよいか分かりにくくなる。

```tsx
// NG
<a href="/recent" aria-current="page">最近のドキュメント</a>
<header>最近のドキュメント</header>
<h1>最近のドキュメント</h1>

// OK
<a href="/recent" aria-current="page">最近のドキュメント</a>
<h1>最近のドキュメント</h1>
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

画面の幅が768px以上（`md`）で、メニューを、名前を隠してアイコンだけを並べた細い帯に畳まない。畳む操作も置かない。名前がツールチップでしか分からず、アイコンを文字と組み合わせる決まり（[コンポーネント](./components.md)の「操作と入力」）とぶつかる。項目は、いつも名前つきで出す。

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
