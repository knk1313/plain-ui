# 設定モーダル

設定モーダルは、左に設定の項目の一覧、右に選んだ項目の設定の内容を置くダイアログである。プロフィール、通知、表示のような、いくつかの項目に分かれた設定を、今の画面を離れずに見直して変えるときに使う。項目が1つだけの設定は、設定モーダルではなく `Dialog` で置く（COMPONENTS-060）。

設定モーダルは `SettingsModal` の中に、項目ごとの `SettingsSection` を並べて置く。開閉とフォーカスの管理は、`Dialog` と `Drawer` と同じく共有の仕組みに任せる（[ダイアログの作り方](./dialog.md#ダイアログの作り方)）。暗幕、Escキー、右上の閉じるボタン（`CloseButton`）で閉じ、閉じた後は開いた要素へフォーカスを戻す。開いている間は、後ろのページのスクロールを止める。閉じ方は、ダイアログの「それ以外のダイアログ」と同じにする。

保存していない変更がある間は、`dirty` を `true` にする（[保存していない変更](../form/unsaved-changes.md)）。`Dialog` の `dirty` と同じく、Escキー、暗幕、閉じるボタン（×）で閉じようとすると、閉じずに、変更を破棄するかの確認のダイアログ（`ConfirmDialog`）を上に重ねて出す。「変更を破棄する」を押したときだけ `onClose` を呼ぶ。確認の文言と閉じ方は `Dialog` と同じで、仕組みも共有する（[ダイアログの部品](./dialog.md#ダイアログの部品)）。項目を切り替えるときは確かめない。

選んでいる項目は、使う側で持つ。開き直したときやリンクから開いたときに同じ項目を出せるように、URLのクエリから読んだ値を `value` に渡し、`onChange` でURLに書く（タブと同じく、履歴に積まずに置き換える）。

幅は768px（`w-3xl`）、高さは640px（`h-160`）にし、項目を切り替えても大きさを変えない。幅と高さの上限はブラウザの既定（画面の幅と高さから余白を引いた値）に任せ、はみ出す分は、見出しと閉じるボタンを残して、一覧と内容の中だけでスクロールする（[LAYOUT-030](../layout/mobile.md#ダイアログの中身を画面からはみ出させない)）。項目を切り替えたら、内容は先頭から見せる。

768px未満では、一覧と内容を並べず、1つずつ見せる。

- 開いた直後は一覧を見せる。項目には、押して内容へ進むことを示す右向きの矢印を出す
- 項目を押す（Enterキー、Spaceキーを含む）と、内容へ切り替え、フォーカスを内容の上の「設定の一覧に戻る」へ移す。一覧が隠れるので、内容の上に項目の名前を出す
- 「設定の一覧に戻る」を押すと、一覧へ切り替え、フォーカスを選んでいた項目へ戻す
- 矢印キーで項目を移っただけでは、内容へ切り替えない

768px以上では、一覧と内容を並べて見せ、選んでいる項目を `NavLink` の今いる項目と同じ色と太さで示す。

| 部品 | props | 値 | 決まり |
| --- | --- | --- | --- |
| `SettingsModal` | `open` | `true`、`false` | 開いているか |
| `SettingsModal` | `onClose` | 関数 | Escキー、暗幕、右上の閉じるボタン、中のボタンで閉じたときに呼ばれる。`open` を `false` にする |
| `SettingsModal` | `title` | 文字列 | 見出し（例：`設定`）。ダイアログと項目の一覧の名前（`aria-labelledby`）になる |
| `SettingsModal` | `value` | 文字列 | 選んでいる項目の `value`。どの項目にも当たらないときは、開発時に `console.warn` で知らせる。使う側で既定の項目に直す |
| `SettingsModal` | `onChange` | `(value: string) => void` | 項目を押したとき、矢印キー、Home、Endで移ったときに、選んだ項目の `value` で呼ぶ。選んでいる項目を押し直したときは呼ばない |
| `SettingsModal` | `pending` | `true`、`false` | 保存している間 `true` にする。Escキー、暗幕、閉じるボタン（×）のどれでも閉じない。閉じるボタンは `aria-disabled` にして押しても何もせず、フォーカスは外さない（`Dialog` の `pending` と同じ）。省いたときは `false` |
| `SettingsModal` | `dirty` | `true`、`false` | 保存していない変更がある間 `true` にする。Escキー、暗幕、閉じるボタン（×）で閉じようとしたときに、変更を破棄するかの確認を重ねて出し、破棄したときだけ `onClose` を呼ぶ（`Dialog` の `dirty` と同じ）。省いたときは `false` |
| `SettingsModal` | `children` | `SettingsSection` | `SettingsSection` を直下に並べる。別の部品で包まない（一覧の項目の名前を `SettingsSection` から読むため） |
| `SettingsSection` | `value` | 空白を含まない文字列 | 項目を見分ける値 |
| `SettingsSection` | `label` | 文字列 | 一覧に出す項目の名前。内容の中で、同じ名前の見出しを繰り返さない（[Tabs](./tabs.md) の COMPONENTS-013 と同じ理由で） |
| `SettingsSection` | `children` | フォームやスイッチなど | 項目の設定の内容 |

項目の中の設定は、押した時点で反映するものはスイッチに、保存のボタンを押してから反映するものはフォームに分ける（[選ぶ部品の使い分け](./choosing.md#選ぶ部品の使い分け)）。1つの項目の中で、2つの反映の仕方を混ぜない。保存のボタンは、その項目の内容の末尾に置く。

```tsx
const section = searchParams.get("settings") ?? "profile";

<SettingsModal
  open={open}
  onClose={() => setOpen(false)}
  title="設定"
  value={section}
  // URLは置き換える（replace）。項目を切り替えても履歴に積まない
  onChange={value => setSearchParams({ settings: value }, { replace: true })}
  pending={saving}
  // 開いたときの値と違う間は、閉じる前に確認する
  dirty={displayName !== savedDisplayName}
>
  <SettingsSection value="profile" label="プロフィール">
    <form className="space-y-6" onSubmit={saveProfile}>
      <Field id="name" label="表示名" required><Input value={displayName} onChange={event => setDisplayName(event.target.value)} /></Field>
      <div className="flex justify-end">
        <Button type="submit" variant="primary" pending={saving} pendingLabel="保存中">保存する</Button>
      </div>
    </form>
  </SettingsSection>
  <SettingsSection value="notifications" label="通知">…</SettingsSection>
  <SettingsSection value="appearance" label="表示">…</SettingsSection>
</SettingsModal>
```

## 設定モーダルの作り方

ネイティブの `<dialog>` を `showModal()` で開き、開閉とフォーカスの管理は `Dialog`、`Drawer` と共有する（`components/dialog/useModalDialog.ts`）。`Dialog` は幅が512px（`w-lg`）で一覧と内容を並べられないため、`Dialog` は使わずに枠を作り、`Dialog` の振る舞いは変えない。

項目の一覧は、縦に並ぶタブ（WAI-ARIAのTabsのパターン。`role="tablist"` に `aria-orientation="vertical"`、`role="tab"`、`role="tabpanel"`）にする。ナビゲーションのリンク（`<nav>` と `<a>`）にはしない。理由は次のとおりである。

- 項目を押しても、ページは移らず、同じダイアログの中で内容が替わる。ページの移動ではないので、リンクにしない（[prohibitions.md](./prohibitions.md#ボタンとリンクを取り違えない) の COMPONENTS-001 と、下の COMPONENTS-059）
- タブの役割は、項目の数と位置、選んでいる項目を読み上げで伝え、選んだ項目と内容を `aria-controls` と `aria-labelledby` で結べる
- Tabキーで止まるのは選んでいる項目だけにでき（roving tabindex）、次のTabキーで内容へ進める。項目の数だけTabキーを押さずに済む（[Tabs](./tabs.md) の COMPONENTS-022 と同じ理由で）
- 選んでいる項目を `value` と `onChange` で使う側が持ち、URLで復元する形が、`Tabs` と同じになる

| 分け方 | 内容 |
| --- | --- |
| ネイティブに任せる | 手前の層への表示、暗幕、ダイアログの外を操作できなくすること、Escキーで閉じること、開いた直後のフォーカス（中の最初のフォーカスできる要素、つまり選んでいる項目へ移す） |
| 共有の仕組みに任せる | `open` との同期、暗幕を押したときに閉じること、後ろのスクロールの停止、閉じた後のフォーカスの戻し、保存中に閉じないこと（`useModalDialog`）。保存していない変更があるときに、閉じる前に確認を重ねること（`useDiscardOnClose`。`Dialog` と共有する） |
| 自作する | 上下の矢印キーでの項目の移動（端では反対の端へ回る。Home、Endで最初と最後へ）。移った項目をすぐに選び、その内容を出すこと（自動の選択）。roving tabindex。768px未満での一覧と内容の切り替えと、切り替えた後のフォーカスの移動。閉じるボタンを、DOMでは一覧と内容の後ろに置くこと（開いた直後のフォーカスを、閉じるボタンではなく選んでいる項目に乗せるため。`Dialog` と同じ） |
| 作らない | 項目の中の項目（2段の一覧）、項目ごとのアイコン、保存していない変更を項目を切り替える前に確かめる仕組み |

`Tabs` は縦に並ぶタブを作らない（[タブの作り方](./tabs.md#タブの作り方)）が、設定モーダルの一覧は、項目の名前が長くても折り返して読めるように、縦に並べる。横に並ぶタブの「その他」のメニューにまとめる仕組みは使わない。

768px未満の切り替えは、CSSの `md:` で見せる側を決め、見せる側の状態だけを部品の中に持つ。768px以上では、どちらの状態でも一覧と内容を並べて見せる。内容へ切り替えた後のフォーカスは、「設定の一覧に戻る」が描かれているとき（768px未満）だけ移す。768px以上で項目を押したときは、フォーカスを押した項目に残す。

選んでいない項目の内容は、`TabPanel` と同じく、要素だけを `hidden` で残し、中身は描かない。項目を切り替えると、その項目の中の入力の値は消える。入力の値は、使う側の状態に持つ。

## 禁止事項

### 設定の項目の一覧を、リンクで作らない

決まり：`COMPONENTS-059`、検査：`review`

ダイアログの中で内容を切り替える項目の一覧を、`<nav>` の中のリンクで作らない。ページの移動だと思って押した利用者が、ブラウザの戻るで前の項目へ戻ろうとして、ダイアログの外の前のページへ戻ってしまう。`SettingsModal` の `SettingsSection` で置き、縦に並ぶタブにする。

```tsx
// NG
<dialog>
  <nav aria-label="設定">
    <a href="#profile" aria-current="page">プロフィール</a>
    <a href="#notifications">通知</a>
  </nav>
  …
</dialog>

// OK
<SettingsModal open={open} onClose={close} title="設定" value={section} onChange={setSection}>
  <SettingsSection value="profile" label="プロフィール">…</SettingsSection>
  <SettingsSection value="notifications" label="通知">…</SettingsSection>
</SettingsModal>
```

### 項目が1つしかない設定に、設定モーダルを使わない

決まり：`COMPONENTS-060`、検査：`review`

項目が1つしかない設定を、`SettingsModal` で置かない。選ぶもののない一覧が幅を取り、768px未満では、一覧から内容へ進む操作が1回余計に要る。`Dialog` で置く。

```tsx
// NG
<SettingsModal open={open} onClose={close} title="通知の設定" value="notifications" onChange={() => {}}>
  <SettingsSection value="notifications" label="通知">…</SettingsSection>
</SettingsModal>

// OK
<Dialog open={open} onClose={close} title="通知の設定">…</Dialog>
```
