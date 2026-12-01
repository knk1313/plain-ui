# メニューの項目とグループ

ナビゲーションのメニューは、項目を `NavLink` で、開閉するグループを `NavGroup` で置き、`<nav>` で包む。項目名の付け方、グループと並び順、選択状態、権限のない項目の見せ方の決まりは、[navigation.md](../navigation.md) に書く。

`NavLink` は、今いる画面の項目を、色に加えて文字の太さでも示し、`aria-current="page"` を付ける。押せない項目は、リンク（`href`）を外して `role="link"` と `aria-disabled="true"` を付け、Tabキーでは止まり、押しても移動しない（[navigation/menu-items.md](../navigation/menu-items.md) の「メニュー項目」）。

`NavGroup` は、名前のボタンを押して、中の項目を開閉する。グループの名前はリンクにしない。グループの中にグループを入れない（2段まで）。

| 部品 | props | 値 | 決まり |
| --- | --- | --- | --- |
| `NavLink` | `href` | 文字列 | 移動先のURL。`disabled` のときは `<a>` に付けない |
| `NavLink` | `current` | `true`、`false` | 今いる画面の項目に付ける。詳細の画面でも、所属する項目に付ける |
| `NavLink` | `disabled` | `true`、`false` | 押せなくする。権限を得られる見込みがあるときだけに使い、`description` に押せない理由と権限の得方を書く |
| `NavLink` | `description` | 文字列 | 項目の名前の下に出す補足。押せない理由と権限の得方を書き、`aria-describedby` で項目から指す |
| `NavLink` | `className` | 余白と幅のクラス | 外側の配置だけに使う。`<a>` に付く |
| `NavLink` | `onClick` など | `a` の標準の属性 | そのまま受け取る。`disabled` のときは `onClick` を呼ばない |
| `NavGroup` | `label` | 文字列 | グループの名前。開閉のボタンに書く |
| `NavGroup` | `defaultOpen` | `true`、`false` | 最初から開いておく。今いる画面の項目を含むグループに付ける。省いたときは閉じる |
| `NavGroup` | `children` | `NavLink` | グループの中の項目 |

```tsx
<nav aria-label="メニュー">
  <NavLink href="/documents" current>ドキュメント</NavLink>
  <NavLink href="/templates/manage" disabled description="管理者の権限が必要です。ワークスペースの管理者に依頼してください。">
    テンプレートの管理
  </NavLink>
  <NavLink href="/trash">ゴミ箱</NavLink>
  <NavGroup label="設定">
    <NavLink href="/settings/workspace">ワークスペース</NavLink>
    <NavLink href="/settings/account">アカウント</NavLink>
  </NavGroup>
</nav>
```
