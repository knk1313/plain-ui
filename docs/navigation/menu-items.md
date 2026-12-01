# メニュー項目

同じ対象への入口は、1つにまとめる。「ドキュメントを作成する」のような操作は、対象の画面にボタンとして置く。「一覧」「カレンダー」のような表示の形式は、画面の中で切り替える。

メニューの定義は1か所に置いて共通にし、権限に応じて項目の見せ方を切り替える。権限のない項目は、画面の中の操作と同じ基準（[interaction/permissions.md](../interaction/permissions.md)の「権限と状態による出し分け」）で、その人が権限を得られる見込みがあるかによって分ける。

- **見込みがある**（管理者に依頼すれば得られる、プランを変えれば使えるなど）：項目を押せなくして、押せない理由と権限の得方を、項目のすぐ下に書く。`NavLink` の `disabled` で押せなくし、`description` に理由と権限の得方を書く。押せない項目は、リンク（`href`）を外し、`role="link"` と `aria-disabled="true"` を付け、名前だけを `opacity-50` で薄くし、`cursor-not-allowed` で示す。Tabキーでは止まり、押しても移動しない。理由の文は、ボタンの押せない理由と同じく `text-sm text-muted-foreground` で書き（[interaction/states.md](../interaction/states.md)の押せない状態）、`aria-describedby` で項目から指す
- **見込みがない**：項目を表示しない

```tsx
<NavLink href="/templates/manage" disabled description="管理者の権限が必要です。ワークスペースの管理者に依頼してください。">
  テンプレートの管理
</NavLink>
```

自分の作業と全体の管理で仕事が分かれる場合は、入口を分けてよい。「テンプレート」「テンプレートの管理」のように対象の名前をそろえ、近くに置く。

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

管理者に依頼すれば得られるなど、権限を得られる見込みのある項目を、隠したり、理由を書かずに押せなくしたりしない。利用者は、その画面があることも、どうすれば開けるかも分からない。画面の中の操作の決まり（[interaction/permissions.md](../interaction/permissions.md)の `INTERACTION-009`）と同じ基準にそろえる。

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
