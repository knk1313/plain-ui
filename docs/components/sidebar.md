# サイドバー

サイドバーは、画面の左に置くメニューの区画である。`Sidebar` で置き、中に `NavLink` と `NavGroup` を並べる。項目の名前、並び順、グループ、選択状態、押せない項目の決まりは、[ナビゲーション](../navigation.md)に従う。

画面の幅が768px以上（`md`）では、区画を畳まずに、名前つきの項目をいつも出す（NAVIGATION-016）。アイコンだけの細い帯には畳まない（NAVIGATION-018）。幅は240px（`w-60`）にし、本文をスクロールしても画面に残す（`sticky`）。項目が画面の高さを超えるときは、区画の中だけでスクロールする。

768px未満では、区画を隠す。`open` と `onClose` を渡したときは、同じ項目を左から出すドロワー（[ドロワー](./drawer.md)）で開く。ドロワーの見出しは `label` にする。項目を選んだらドロワーを閉じる。押せない項目（`disabled` の `NavLink`）を押しても閉じない。ドロワーを開いたまま画面が768px以上に広がったら、`onClose` を呼んで閉じる。

`Sidebar` は `<nav>` を描き、`label` を `aria-label` にする。768px以上の区画とドロワーの中で、同じ名前の `<nav>` を1つずつ描くが、どちらか一方しか見えず、読み上げにも一方しか出ない。

| props | 値 | 決まり |
| --- | --- | --- |
| `label` | 文字列 | メニューの名前。`<nav>` の `aria-label` と、ドロワーの見出しになる。省いたときは「メニュー」 |
| `open` | `true`、`false` | 768px未満で、ドロワーを開いているか。開閉は使う側で持つ。`onClose` と一緒に渡すか、両方省く。省いたときは、ドロワーを作らない |
| `onClose` | 関数 | Escキー、暗幕、閉じるボタン、項目を選んだとき、768px以上に広がったときに呼ばれる。`open` を `false` にする |
| `belowHeader` | `true`、`false` | `Header` の下に置く。区画を止める上端を、`Header` の高さ（56px）だけ下げ、高さもその分だけ減らす。省いたときは `false` |
| `children` | `NavLink`、`NavGroup` | メニューの項目。画面だけの操作のボタンは入れない（NAVIGATION-002） |
| `className` | 余白のクラス | 外側の配置だけに使う |

## Header との使い分け

768px未満のメニューを開く形は、`Header` の `nav`（ヘッダーの下に開く）と、`Sidebar` のドロワー（左から出す）の2つがある。1つの画面では、どちらか1つだけを使う（COMPONENTS-051）。どちらの形でも、768px以上では `Sidebar` の区画でメニューをいつも出す。

| 画面 | 768px未満のメニュー | `Sidebar` に渡すもの |
| --- | --- | --- |
| 上に `Header` を置き、通知やユーザーメニューのような共通の機能をそこに置く | `Header` の `nav`。ヘッダーのボタンで、ヘッダーの下に開く | `belowHeader`。`open` と `onClose` は渡さない |
| `Header` を置かない（アプリの名前や共通の機能を、本文の上やサイドバーの中に置く） | `Sidebar` のドロワー。開くボタンは、使う側が本文の上端に768px未満だけ（`md:hidden`）置く | `open` と `onClose` |

`Header` の `nav` は、768px以上では出ない。`Header` を置く画面で、768px以上のメニューを出すために `Sidebar` を置く。メニューの定義は1か所に置き、`Header` の `nav` と `Sidebar` に同じものを渡す（NAVIGATION-005）。

```tsx
// Header と組む
<Header brand="Plain Docs" nav={<div className="space-y-1"><NavItems route={route} /></div>}>
  <Button variant="ghost" size="icon" aria-label="通知"><BellIcon aria-hidden="true" className="size-4" /></Button>
</Header>
<div className="flex">
  <Sidebar belowHeader>
    <NavItems route={route} />
  </Sidebar>
  <main id="main" tabIndex={-1} className="@container min-w-0 flex-1 p-4 md:p-6">…</main>
</div>

// Header を置かずに、ドロワーと組む
const [menuOpen, setMenuOpen] = useState(false);

<div className="flex">
  <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)}>
    <NavItems route={route} />
  </Sidebar>
  <main id="main" tabIndex={-1} className="@container min-w-0 flex-1 p-4 md:p-6">
    <div className="md:hidden">
      <Button variant="ghost" size="icon" aria-label="メニューを開く" aria-haspopup="dialog" onClick={() => setMenuOpen(true)}>
        <MenuIcon aria-hidden="true" className="size-4" />
      </Button>
    </div>
    …
  </main>
</div>
```

```tsx
// constants/navigation.tsx：メニューの定義を1か所に置く
export function NavItems({ route }: { route: string }) {
  return (
    <>
      <NavLink href="/documents" current={route.startsWith("/documents")}>ドキュメント</NavLink>
      <NavLink href="/trash" current={route === "/trash"}>ゴミ箱</NavLink>
      <NavGroup label="設定" defaultOpen={route.startsWith("/settings")}>
        <NavLink href="/settings/workspace" current={route === "/settings/workspace"}>ワークスペース</NavLink>
        <NavLink href="/settings/account" current={route === "/settings/account"}>アカウント</NavLink>
      </NavGroup>
    </>
  );
}
```

768px以上の区画とドロワーには、同じ `children` を2回描く。`NavGroup` の開閉は、それぞれで別に持つ。今いる画面の項目を含むグループは、`defaultOpen` で開いておく。

## 禁止事項

### 768px未満のメニューを、Header とサイドバーの両方で開かない

決まり：`COMPONENTS-051`、検査：`review`

`Header` を置く画面で、`Sidebar` にも `open` と `onClose` を渡し、ドロワーを開くボタンを置かない。768px未満で、同じメニューを開くボタンが2つ並び、どちらを押せばよいか分からない。`Header` を置く画面では、768px未満のメニューを `Header` の `nav` に任せる。

```tsx
// NG：ヘッダーのボタンと、ドロワーのボタンの2つで、同じメニューを開く
<Header brand="Plain Docs" nav={<NavItems route={route} />} />
<Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} belowHeader>
  <NavItems route={route} />
</Sidebar>
<Button className="md:hidden" variant="ghost" size="icon" aria-label="メニューを開く" onClick={() => setMenuOpen(true)}>…</Button>

// OK
<Header brand="Plain Docs" nav={<NavItems route={route} />} />
<Sidebar belowHeader>
  <NavItems route={route} />
</Sidebar>
```

### サイドバーを nav で包まない

決まり：`COMPONENTS-052`、検査：`review`

`Sidebar` を `<nav>` で包んだり、`Sidebar` の中に `<nav>` を入れたりしない。`Sidebar` は自分で名前つきの `<nav>` を描く。包むと、読み上げのランドマークの一覧に、同じメニューが入れ子で2つ並ぶ。名前を変えたいときは `label` を渡す。

```tsx
// NG
<nav aria-label="メニュー">
  <Sidebar>
    <NavItems route={route} />
  </Sidebar>
</nav>

// OK
<Sidebar label="メニュー">
  <NavItems route={route} />
</Sidebar>
```
