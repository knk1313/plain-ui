# タブ

タブは、`Tabs` の中に、`TabList` と `Tab`、`TabPanel` を組み合わせて置く。選択中のタブは使う側で持ち、URLから読んだ値を `value` に渡し、`onChange` でURLに書く。URLは履歴に積まずに置き換える（`replace`）。タブを切り替えるたびに履歴が増えると、ブラウザの戻るで前のページへ戻れなくなる。

| 部品 | props | 値 | 決まり |
| --- | --- | --- | --- |
| `Tabs` | `value` | 文字列 | 選択中のタブの `value` |
| `Tabs` | `onChange` | `(value: string) => void` | タブを押したとき、矢印キー、Home、Endで移ったときに、選んだタブの `value` で呼ぶ。選択中のタブを押し直したときは呼ばない |
| `TabList` | `aria-label`、`aria-labelledby` | 文字列 | タブの並びの名前。見える見出しがあれば `aria-labelledby` で結ぶ |
| `TabList` | `children` | `Tab` | `Tab` を直下に並べる。別の部品で包まない（入りきらないときに、メニューの項目の名前を `Tab` から読むため） |
| `Tab`、`TabPanel` | `value` | 空白を含まない文字列 | 対応する `Tab` と `TabPanel` に同じ値を渡す |
| `Tab` | `children` | 文字列 | タブの名前。入りきらないときは、そのまま「その他のタブ」のメニューの項目の名前になる |

```tsx
const tab = searchParams.get("tab") ?? "content";

// URLは置き換える（replace）。タブを切り替えても履歴に積まない
<Tabs value={tab} onChange={value => setSearchParams({ tab: value }, { replace: true })}>
  <TabList aria-label="ドキュメント">
    <Tab value="content">内容</Tab>
    <Tab value="comments">コメント</Tab>
    <Tab value="history">履歴</Tab>
  </TabList>
  <TabPanel value="content" className="mt-4">…</TabPanel>
  <TabPanel value="comments" className="mt-4">…</TabPanel>
  <TabPanel value="history" className="mt-4">…</TabPanel>
</Tabs>
```

タブが横幅に入りきらないときは、`TabList` が入りきらないタブを、並びの末尾の「その他のタブ」のメニュー（`Menu`）にまとめる。使う側で幅を測ったり、タブを数で切ったりしない。並びの幅は `TabList` の置き場所の幅で決まるので、横に並ぶ要素の中に置くときは、`TabList` に `min-w-0 flex-1` のような縮められる幅を渡す。

- 先頭から順に入るだけ並べ、残りをメニューにまとめる。並びの順は変えない
- 選択中のタブは、メニューにまとめない。入りきらない位置にあるときは、見えている末尾のタブと入れ替えて、並びの末尾に出す。選択中のタブはTabキーで止まる唯一のタブで、パネルの名前（`aria-labelledby`）の元でもあり、どれを見ているかが並びから分かるようにするためである
- メニューの項目が1つだけになるときは、もう1つタブをまとめる。操作が1つのメニューは作らない（[メニュー](./menu.md#メニュー)）
- 「その他のタブ」のボタンは、枠のない `ghost`（`Menu` の `variant="ghost"`）で描き、タブの並びに溶け込ませる。名前は「その他」ではなく「その他のタブ」にし、何をまとめたメニューかを、読み上げでも名前だけで分かるようにする。タブの名前は `text-trim` で包み、ボタンの文言（`Button` も `text-trim` で包む）と字の高さを揃える（[layout/alignment.md](../layout/alignment.md) の LAYOUT-033）
- 矢印キーとHome、Endは、並びに見えているタブだけで回る。まとめたタブへは、「その他のタブ」のボタンから移る
- メニューの項目を選ぶと、そのタブの `value` で `onChange` を呼び、選んだタブを並びに出して、フォーカスをそのタブへ移す

## タブの作り方

自作し、WAI-ARIAのTabsのパターン（`role="tablist"`、`role="tab"`、`role="tabpanel"`）に合わせる。タブに相当するネイティブの要素はない。

| 分け方 | 内容 |
| --- | --- |
| ネイティブに任せる | なし。選択中のタブをURLで復元するのは、使う側のルーターで行う |
| 自作する | 矢印キーでのタブの移動（左右の矢印キーで隣へ、端では反対の端へ回る。Home、Endで最初と最後へ）。移ったタブをすぐに選び、そのパネルを出すこと（自動の選択）。roving tabindexで、Tabキーで止まるのは選択中のタブだけにし、ほかのタブは `tabIndex={-1}` にする。`aria-selected`、`aria-controls`、`aria-labelledby` の付け方。タブの並びの幅を `ResizeObserver` で測り、入りきらないタブを「その他のタブ」のメニューにまとめること |
| 作らない | 縦に並ぶタブ、タブの中のタブ、移っただけでは選ばず、SpaceキーかEnterキーで選ぶ操作（手動の選択） |

矢印キーで移ったタブは、すぐに選ぶ。APGのTabs Patternが、パネルを目立った遅れなく出せるなら、フォーカスを受けたタブを自動で選ぶことを推奨しているためである。HomeキーとEndキーで最初と最後のタブへ移るのも、APGのキーボード操作に沿う（APGでは省いてよい操作だが、タブが多いときに端まで矢印キーを押し続けずに済むため、作る）。

自動の選択では、矢印キーを押すたびにパネルが切り替わる。パネルの中身の読み込みに時間がかかると、タブを移るたびに待たされるため、パネルは遅れなく出せるようにする。

入りきらないタブをまとめる「その他のタブ」のボタンは、`tablist` の外（すぐ後ろ）に置く。WAI-ARIAでは `tablist` の子は `tab` だけで、メニューを開くボタンを `tab` に混ぜると、タブの数と位置の読み上げがずれるためである。まとめたタブは、要素を残したまま `hidden` にし、パネルの `aria-labelledby` と、タブの `aria-controls` の先を消さない。メニューの項目は `menuitem` にし、選択中の印（`menuitemradio`）は付けない。選択中のタブはメニューに入らないためである。

タブの幅は、すべてのタブの名前を写した見えない層で測る。まとめたタブは `hidden` で幅が0になり、その場では測れないためである。描いた直後、画面に出す前に測るので、入りきらないタブが一瞬はみ出して見えることはない。

## 禁止事項

### タブの選択をURLから外さない

決まり：`COMPONENTS-012`、検査：`review`

選択中のタブを、画面の中の状態だけで持たない。URLで復元できるようにする。

```tsx
// NG
const [tab, setTab] = useState("comments");

// OK：/documents/42?tab=history のように、URLから読む
const tab = searchParams.get("tab") ?? "comments";
```

### タブの名前を見出しで繰り返さない

決まり：`COMPONENTS-013`、検査：`review`

タブの名前と同じ見出しを、パネルの中に置かない。

```tsx
// NG
<TabPanel value="history">
  <h2>履歴</h2>
  …
</TabPanel>

// OK
<TabPanel value="history">…</TabPanel>
```

### タブのすべてをTabキーの止まる位置にしない

決まり：`COMPONENTS-022`、検査：`review`

タブを並べるときに、すべてのタブをTabキーで1つずつ止まる位置にしない。タブの数だけTabキーを押さないと、パネルに進めない。Tabキーで止まるのは選択中のタブだけにし、ほかのタブへは矢印キーで移る。

```tsx
// NG
<button role="tab" aria-selected="true">内容</button>
<button role="tab" aria-selected="false">履歴</button>

// OK
<button role="tab" aria-selected="true" tabIndex={0}>内容</button>
<button role="tab" aria-selected="false" tabIndex={-1}>履歴</button>
```
