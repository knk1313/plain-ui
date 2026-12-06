# コンポーザーパネル

コンポーザー（AIやチャットに送る文章の入力欄）の上に開く、コマンドや候補の一覧は、`ComposerPanel` で置く。入力欄に「/」を入力したときのコマンドの一覧や、「@」を入力したときの人の一覧のように、入力の途中で候補を1つ選び、入力欄の文字に差し込むときに使う。

パネルは、渡した入力欄の真上に、入力欄と同じ幅で開く（上に入りきらないときは下に開く）。フォーカスは入力欄に置いたまま、上下の矢印キーで候補を移り（端では反対の端へ回る）、Enterキーで選ぶ。Escキーと、入力欄から離れたときには `onClose` を呼ぶ。開いている間の上下の矢印キー、Enterキー、Escキーは、入力欄の外へ伝えない。開いている間のEnterキーで送信せず、ダイアログの中でもEscキーでダイアログを閉じない。かな漢字の変換中は、これらのキーを変換に任せる（[a11y.md](../a11y.md#かな漢字の変換中のキーを部品の操作に使わない) の A11Y-016）。Shift+Enterキーは、開いている間も改行に使う。

開く時機、候補の絞り方、選んだ後に入力欄の文字をどう書き換えるかは、使う側で決める。パネルは入力欄の文字を読まず、書き換えない。「/」で始まるコマンド、「@」で始まる人のように、何を入力したら開くかがコンポーザーごとに違うためである。

| props | 値 | 決まり |
| --- | --- | --- |
| `anchor` | 入力欄の `ref`（`RefObject<HTMLTextAreaElement \| HTMLInputElement \| null>`） | パネルを結ぶ入力欄。パネルは、この入力欄に `aria-autocomplete="list"`、`aria-controls`、`aria-activedescendant` と `anchor-name` を付け、キーボードの処理を足す。外したときに、付けた属性を外す。`Composer` に渡した `ref`（入力欄の `textarea`）をそのまま渡す |
| `open` | `true`、`false` | 開いているか。入力欄の文字から、使う側で決める |
| `label` | 文字列 | 候補の一覧の名前。読み上げで、何の候補かを伝える（「コマンド」） |
| `options` | `{ value: string; label: string; description?: string }` の配列 | 候補。使う側が、入力した語で絞ってから渡す。並べた順に出し、開いたときと候補が変わったときは先頭を指す。`description` は名前の下に小さく出す |
| `onSelect` | `(option) => void` | 候補を選んだとき（Enterキーか、押したとき）に呼ぶ。入力欄の文字を書き換え、`open` を `false` にする |
| `onClose` | `() => void` | Escキーを押したときと、入力欄から離れたときに呼ぶ。`open` を `false` にする |
| `emptyMessage` | 文字列 | 候補が0件のときに、一覧に出す文。読み上げにも伝える。省いたときは「一致する候補がありません。」 |

候補が0件の間と、Shift+Enterキーを押したときは、Enterキーを入力欄に任せる（コンポーザーの送信）。候補にない語を、そのまま送れるようにするためである。

```tsx
const inputRef = useRef<HTMLTextAreaElement>(null);
const [text, setText] = useState("");
// Esc キーで閉じたときの文字。文字を変えるまで開き直さない
const [closedAt, setClosedAt] = useState<string | null>(null);
// 「/」で始まり、空白を含まない間だけ開く
const query = text.startsWith("/") && !/\s/.test(text) ? text.slice(1) : null;

<Composer ref={inputRef} aria-label="メッセージ" value={text} onChange={setText} onSubmit={send} />
<ComposerPanel
  anchor={inputRef}
  open={query !== null && closedAt !== text}
  label="コマンド"
  options={query === null ? [] : commands.filter(command => command.value.startsWith(query))}
  onSelect={option => setText(`/${option.value} `)}
  onClose={() => setClosedAt(text)}
/>
```

## モデルの選択

使うモデルのように、選んだ1つを残して見せる選択は、`ComposerPanel` ではなく、`Popover` と `RadioGroup` で組む（COMPONENTS-070）。開くボタンの名前に、選んでいるモデルを書く。モデルと推論強度を選ぶ組み立ては、[ModelEffort](./model-effort.md) にまとめてある。

```tsx
<Popover label={`モデル：${current.label}`}>
  <RadioGroup legend="モデル" name="model" value={model} onChange={setModel}>
    <Radio value="fast">速い</Radio>
    <Radio value="standard">標準</Radio>
    <Radio value="deep">じっくり</Radio>
  </RadioGroup>
</Popover>
```

## コンポーザーパネルの作り方

[コンボボックス](./combobox.md)と同じく、WAI-ARIAのCombobox Patternの「リストの自動補完」の形で作り、`popover="manual"` で最前面の層に出す。新しい操作の形は作らない。

| 分け方 | 内容 |
| --- | --- |
| ネイティブに任せる | 手前の層への表示（`popover="manual"`）、anchor positioningでの置き方（入力欄の真上・左端そろえ、上に入らなければ下に出す） |
| 自作する | `role="listbox"`、`role="option"` と、入力欄の `aria-autocomplete`、`aria-controls`、`aria-activedescendant`。矢印キーでの候補の移動、Enterキーでの選択、Escキーで閉じること、入力欄から離れたときに閉じること。候補を押してもフォーカスを入力欄に残すこと。0件のときの `role="status"` での読み上げ。anchor positioningに対応しないブラウザでの置き方（`lib/anchor.ts` の `placeAboveAnchor`） |
| 作らない | 入力欄の文字を読んで開く時機を決めること、候補の絞り込み、選んだ候補を入力欄に差し込むこと、Tabキーでの選択、重なり順の `z-` |

入力欄は使う側（`Composer`）が持つので、要素を `anchor` で受け取り、属性とキーボードの処理を外から付ける。キーボードの処理は入力欄に直接付けるので、使う側の `onKeyDown`（Reactはルートの要素で受ける）より先に届き、受けたキーは外へ伝えない。

入力欄には `role="combobox"` を付けず、複数行の入力欄（`textarea`）のままにする。`combobox` の役割を付けると、複数行の入力欄であることが読み上げで伝わらなくなるためである。同じ理由で、`textbox` の役割では使えない `aria-expanded` も付けない。指している候補は、`aria-activedescendant` で伝える。

## 禁止事項

### 候補の一覧へフォーカスを移さない

決まり：`COMPONENTS-069`、検査：`review`

コマンドや候補の一覧を開いたときに、フォーカスを一覧の候補へ移さない。入力の途中で入力欄からフォーカスが外れ、続きを入力できなくなる。フォーカスは入力欄に置いたまま、指している候補を `aria-activedescendant` で伝える。

```tsx
// NG：候補をボタンで並べ、開いたら最初の候補へフォーカスを移す
<div popover="manual">
  {commands.map(command => <button key={command.value} onClick={() => insert(command)}>{command.label}</button>)}
</div>

// OK
<ComposerPanel anchor={inputRef} open={open} label="コマンド" options={commands} onSelect={insert} onClose={close} />
```

### 選んだ状態を残す選択を、候補のパネルやメニューで作らない

決まり：`COMPONENTS-070`、検査：`review`

モデルの選択のように、選んだ1つを残して見せる選択を、`ComposerPanel` や `Menu` で作らない。どちらも選んだら閉じる一覧で、どれを選んでいるかが一覧の中で分からない。`Popover` の中に `RadioGroup` を置き、選んでいるものを開くボタンの名前にも書く。

```tsx
// NG
<Menu label="モデル">
  <MenuItem onClick={() => setModel("fast")}>速い</MenuItem>
  <MenuItem onClick={() => setModel("standard")}>標準</MenuItem>
</Menu>

// OK
<Popover label={`モデル：${current.label}`}>
  <RadioGroup legend="モデル" name="model" value={model} onChange={setModel}>
    <Radio value="fast">速い</Radio>
    <Radio value="standard">標準</Radio>
  </RadioGroup>
</Popover>
```
