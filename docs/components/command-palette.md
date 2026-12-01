# コマンドパレット

コマンドパレットは、操作や画面を名前で探して実行する近道として、`CommandPalette` で置く。⌘K（macOSとiOS）かCtrl+K（ほか）で開き、入力した語で項目を絞り、Enterキーで実行する。

コマンドパレットは近道であり、操作の置き場所ではない。パレットに入れる操作と画面は、どれも画面の目に見える場所（ボタン、メニュー、ナビゲーション）にも置く。パレットを知らない人、キーボードを使わない人、タッチの画面の人も、同じ操作にたどり着けるようにするためである（[interaction/states.md](../interaction/states.md) の「hoverでしか見えない操作を作らない」と同じ考え方）。パレットを開く操作も、ショートカットだけにせず、画面に開くボタンを置き、ボタンにショートカットを添える。

右クリックで開くメニュー（ContextMenu）は作らない。同じ操作を目に見えるボタンにも置く決まりがあり、右クリックを乗っ取ると、ブラウザのメニューも使えなくなるためである（[#65](https://github.com/knk1313/plain-ui/issues/65)）。

## コマンドパレットの部品

開閉の状態は使う側で持ち、`open` で開き、`onClose` で `open` を `false` にする。項目を選ぶと、部品がパレットを閉じ、開いた要素へフォーカスを戻してから、項目の `onSelect` を呼ぶ。項目からダイアログを開いても、閉じた後のフォーカスは正しく戻る。

開いた直後のフォーカスは入力欄に置き、先頭の項目を指す。フォーカスは入力欄に置いたまま、上下の矢印キーで項目を移り（見出しをまたいで移り、端では反対の端へ回る）、Enterキーで実行する。項目を押しても実行する。Escキーと暗幕を押すと閉じる。開き直すと、前に入力した語を消す。かな漢字の変換中は、矢印キー、Enterキー、Escキーを変換に任せ、確定してから絞る（[a11y.md](../a11y.md#かな漢字の変換中のキーを部品の操作に使わない) の A11Y-016）。

項目は、`group` の見出しごとに、初めに出てきた順でまとめる。合う項目が0件のときは、`emptyMessage` を一覧に出し、読み上げにも伝える。項目の `shortcut` は、項目の右に `<kbd>` で表示する。表示するだけなので、キーの登録は使う側で行う。

| props | 値 | 決まり |
| --- | --- | --- |
| `open` | `true`、`false` | 開いているか |
| `onClose` | 関数 | Escキー、暗幕で閉じたとき、項目を選んだときに呼ばれる。`open` を `false` にする |
| `items` | `CommandPaletteItem` の配列 | 項目。並べた順に出し、見出しのあるものは見出しごとにまとめる |
| `label` | 文字列 | パレットと入力欄の名前（`aria-label`）。省いたときは「操作や画面を検索」 |
| `placeholder` | 文字列 | 入力欄のプレースホルダ。入力例だけを書く（[form/placeholder.md](../form/placeholder.md)） |
| `emptyMessage` | 文字列 | 合う項目が0件のときに出す文。省いたときは「一致する操作や画面がありません。」 |

| 項目（`CommandPaletteItem`） | 値 | 決まり |
| --- | --- | --- |
| `id` | 文字列 | 項目を見分ける値。`items` の中で重ねない |
| `label` | 文字列 | 一覧に出す名前。画面に置いたボタンやリンクと同じ文言にし、何が起きるかを書く（「ドキュメントを作成する」「ゴミ箱を開く」）。絞り込みにも使う |
| `group` | 文字列 | 見出し（「操作」「画面」など）。省いた項目は、見出しのないまとまりにする |
| `keywords` | 文字列の配列 | 名前のほかに、絞り込みに使う語（別の言い方、英語の名前など）。一覧には出さない |
| `shortcut` | 文字列 | 項目のショートカットの表示（`⌘N`、`Ctrl+N`）。キーの登録は使う側で行う |
| `onSelect` | 関数 | 選んだときの処理。パレットを閉じてから呼ぶ |

絞り込みは、名前と `keywords` の部分一致にする（全角と半角、大文字と小文字を区別しない。`Combobox` の既定の絞り方と同じ）。

### 権限のない操作

利用者に権限がなくて実行できない操作は、パレットに出さない。部品は項目を押せなくする形（`disabled`）を持たないので、使う側が、権限で `items` を絞ってから渡す。

画面の中の操作は、権限を得られる見込みがあれば、押せなくして理由と権限の得方を書く（[権限と状態による出し分け](../interaction/permissions.md#権限)）。パレットは、名前で探してすぐ実行する近道なので、実行できない項目を並べると、探した結果が実行できないものばかりになる。押せない理由と権限の得方は、画面に置いた同じ操作（押せないボタンやメニューの項目）が伝える。対象の状態によって使えない操作（ゴミ箱の中のドキュメントの編集など）も、同じくパレットに出さない。

```tsx
// 権限のない操作は、パレットに渡す前に外す
const items: CommandPaletteItem[] = [
  { id: "create", group: "操作", label: "ドキュメントを作成する", onSelect: create, allowed: can("document:create") },
  { id: "share", group: "操作", label: "ドキュメントを共有する", onSelect: share, allowed: can("document:share") },
  { id: "trash", group: "画面", label: "ゴミ箱を開く", onSelect: () => navigate("/trash"), allowed: true },
]
  .filter(item => item.allowed)
  .map(({ allowed, ...item }) => item);

<CommandPalette open={open} onClose={() => setOpen(false)} items={items} />
```

### ショートカットで開く

⌘K（Ctrl+K）で開くには、パレットを置く画面で、`useCommandPaletteShortcut` を1回だけ呼ぶ。キーを押すと、渡した関数を呼ぶ。macOSとiOSでは⌘Kだけを、ほかではCtrl+Kだけを受ける。macOSのCtrl+Kは、入力欄で行の後ろを消すOSの操作なので奪わない。

フックは、開くボタンに出すショートカットの表示（`label`）と、`aria-keyshortcuts` に渡す値（`ariaKeyShortcuts`）を返す。開くボタンに添えて、ショートカットがあることを見える形と読み上げで伝える。

```tsx
const [open, setOpen] = useState(false);
const shortcut = useCommandPaletteShortcut(() => setOpen(true));

// 開くボタンを画面に置き、ショートカットを添える（COMPONENTS-044）
<Button aria-keyshortcuts={shortcut.ariaKeyShortcuts} onClick={() => setOpen(true)}>
  <SearchIcon aria-hidden="true" className="size-4 text-icon" />
  操作や画面を検索
  <kbd className="font-sans text-sm text-muted-foreground">{shortcut.label}</kbd>
</Button>

// 項目は、どれも画面の目に見える場所にも置く（COMPONENTS-043）
<CommandPalette
  open={open}
  onClose={() => setOpen(false)}
  items={[
    { id: "create", group: "操作", label: "ドキュメントを作成する", keywords: ["新規"], onSelect: create },
    { id: "trash", group: "画面", label: "ゴミ箱を開く", onSelect: () => navigate("/trash") },
  ]}
/>
```

## コマンドパレットの作り方

ダイアログ（`Dialog`）と同じく、ネイティブの `<dialog>` を `showModal()` で開き、開閉とフォーカスの管理は `useModalDialog` を共有する。中の入力欄と一覧は、`Combobox` と同じ作り方（WAI-ARIAのCombobox パターン）にする。

| 分け方 | 内容 |
| --- | --- |
| ネイティブに任せる | 手前の層への表示、暗幕、パレットの外を操作できなくすること、Escキーで閉じること、開いた直後のフォーカス（中の最初の要素である入力欄へ移す） |
| 自作する（`useModalDialog` と共有） | `open` との同期、暗幕を押したときに閉じること、後ろのページのスクロールの停止、閉じた後に開いた要素へフォーカスを戻すこと |
| 自作する（パレットだけ） | `role="combobox"` の入力欄と `role="listbox"` の一覧、見出しの `role="group"`。指している項目を `aria-activedescendant` で伝えること。矢印キーとEnterキー。開くたびに語を消すこと。0件の文を `role="status"` で伝えること。⌘K（Ctrl+K）で開くフック |
| 作らない | 項目の中の階層（サブコマンド）、使った順に並べ替えること、右クリックで開くメニュー |

一覧はいつも出ているので、入力欄の `aria-expanded` はいつも `true` にする。一覧の高さは決めておき（`h-80`）、絞っても入力欄の位置を動かさない。暗幕は `backdrop:bg-overlay/50` で塗り、手前の層に出るので `z-` のクラスは付けない。

## 禁止事項

### コマンドパレットにだけある操作を作らない

決まり：`COMPONENTS-043`、検査：`review`

パレットの中でしか実行できない操作や、たどり着けない画面を作らない。パレットを知らない人、キーボードを使わない人、タッチの画面の人が、その操作を使えなくなる。同じ操作を、画面の目に見える場所（ボタン、メニュー、ナビゲーション）にも置き、パレットは近道にする。

```tsx
// NG：「書き出す」がパレットの中にしかない
<CommandPalette open={open} onClose={close} items={[{ id: "export", label: "PDFに書き出す", onSelect: exportPdf }]} />

// OK：画面のメニューにも同じ操作を置く
<Menu label="その他の操作">
  <MenuItem onClick={exportPdf}>PDFに書き出す</MenuItem>
  <MenuItem onClick={duplicate}>複製する</MenuItem>
</Menu>
<CommandPalette open={open} onClose={close} items={[{ id: "export", label: "PDFに書き出す", onSelect: exportPdf }]} />
```

### ショートカットだけで開けるパレットにしない

決まり：`COMPONENTS-044`、検査：`review`

パレットを、⌘K（Ctrl+K）のショートカットだけで開く形にしない。ショートカットを知らない人やキーボードのない人は、パレットがあることに気づけない。画面に開くボタンを置き、ボタンにショートカットの表示と `aria-keyshortcuts` を添える。

```tsx
// NG：開くボタンがない
useCommandPaletteShortcut(() => setOpen(true));

// OK
const shortcut = useCommandPaletteShortcut(() => setOpen(true));
<Button aria-keyshortcuts={shortcut.ariaKeyShortcuts} onClick={() => setOpen(true)}>
  操作や画面を検索
  <kbd className="font-sans text-sm text-muted-foreground">{shortcut.label}</kbd>
</Button>
```

### 権限のない操作をパレットに並べない

決まり：`COMPONENTS-101`、検査：`review`

利用者に権限がなくて実行できない操作を、パレットの項目に入れない。選んでも何も起きないか、エラーになり、近道として使えない。権限で `items` を絞ってから渡す。押せない理由と権限の得方は、画面に置いた同じ操作で伝える。

```tsx
// NG：共有の権限がない人にも、「ドキュメントを共有する」を出す
<CommandPalette open={open} onClose={close} items={[{ id: "share", label: "ドキュメントを共有する", onSelect: share }]} />

// OK：権限のある人にだけ出す
<CommandPalette
  open={open}
  onClose={close}
  items={canShare ? [{ id: "share", label: "ドキュメントを共有する", onSelect: share }] : []}
/>
```
