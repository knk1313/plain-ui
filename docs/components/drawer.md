# ドロワー

ドロワーは、画面の端から出すパネルである。今の画面を見せたまま、768px未満のナビゲーションや、一覧の項目の詳細のような補助の中身を出すときに使う。入力や編集のフォームと、実行する前の確認には、ドロワーではなくダイアログを使う。

ドロワーは `Drawer` で置く。ダイアログと同じく、ネイティブの `<dialog>` を `showModal()` で最前面の層に出し、開閉とフォーカスの管理を `Dialog` と共有する（[ダイアログの作り方](./dialog.md#ダイアログの作り方)）。暗幕を押すと閉じ、Escキーでも閉じる。閉じた後は、開いた要素へフォーカスを戻す。開いている間は、後ろのページのスクロールを止める。見出しの横に、閉じるボタン（`CloseButton`）を置く。

高さは画面いっぱい（`h-dvh`）にし、幅は320px（`w-80`）にする。幅の上限はブラウザの既定（画面の幅から余白を引いた値）に任せ、狭い画面でも暗幕を押せる所を残す。中身が多いときは、見出しと閉じるボタンを残して、中身だけをスクロールする。中身がはみ出したときは、中身の枠を「〈見出し〉の内容」という名前の `region` にし、Tab キーで止まれるようにする。文章だけの長い中身でも、キーボードの矢印キーで読み進められるようにするためである。収まっているときは、Tab の止まる所を増やさない。

出るときは、外から端へ200msで位置だけを動かす。動きを減らす設定にしている利用者には、動かさずに出す（[インタラクション](../interaction/motion.md)の動き）。閉じるときは動かさない。

| props | 値 | 決まり |
| --- | --- | --- |
| `open` | `true`、`false` | 開いているか |
| `onClose` | 関数 | Escキー、暗幕、閉じるボタン、中のボタンで閉じたときに呼ばれる。`open` を `false` にする |
| `title` | 文字列 | 見出し。ドロワーの名前（`aria-labelledby`）になる |
| `side` | `right`、`left` | 出す端。省いたときは `right`。768px未満のナビゲーションは `left` にする |
| `children` | ナビゲーションや詳細など | 中身 |

768px未満のメニューをドロワーで作るときは、左から出し、開くボタンは768px未満だけに出す（768px以上で常に出す決まりは [navigation/header-and-transition.md](../navigation/header-and-transition.md) の NAVIGATION-016）。項目を選んだら、ドロワーを閉じる。押せない項目（`href` のない `a`）を押しても閉じないように、`closest("a[href]")` で選んだかを確かめる。メニューのドロワーは、`Header` と `Sidebar` が持っているので、ふつうはそちらを使う（[サイドバー](./sidebar.md)の「Header との使い分け」）。

```tsx
<nav aria-label="メニュー" className="hidden md:block">{items}</nav>
<div className="md:hidden">
  <Button variant="ghost" size="icon" aria-label="メニューを開く" onClick={() => setMenuOpen(true)}>
    <MenuIcon aria-hidden="true" className="size-4" />
  </Button>
</div>
<Drawer open={menuOpen} onClose={() => setMenuOpen(false)} title="メニュー" side="left">
  {/* 項目を選んだら閉じる。画面を移っても開いたままにしない。押せない項目（href のない a）では閉じない */}
  <nav aria-label="メニュー" onClick={event => (event.target as Element).closest("a[href]") && setMenuOpen(false)}>
    {items}
  </nav>
</Drawer>

<Drawer open={detailsOpen} onClose={() => setDetailsOpen(false)} title="ドキュメントの詳細">
  <dl>…</dl>
</Drawer>
```
