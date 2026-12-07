# プロンプトボックス

エージェントに指示を送る入力欄は、`PromptBox` で置く。1つの枠の中に、上から添付（`above`）、複数行の入力欄、足元の行を積む。枠の上の行には、作業しているブランチとフォルダを出す。足元の行は、左に補助の操作（`actions`）、右に送信か停止のボタンを置く。

[コンポーザー](./composer.md)は、入力欄の右に送信のボタンを並べるチャットの形である。`PromptBox` は、添付やモデルの選択のように、指示に付ける設定が多いAIコーディングの形で、設定を入力欄と同じ枠の足元に集める。送信の約束事は同じで、実装も共有する。

Enter キーで送信し、Shift+Enter キーで改行する。かな漢字の変換を確定する Enter キーでは送らない。空のときと、空白と改行だけのときは送らず、送信のボタンを押したときは入力欄へフォーカスを移す。タッチの画面では、Enter キーで改行し、送信はボタンだけで行う。続けて2回押しても1回だけ送る。送らなかったとき（添付のアップロード中など）は、`onSubmit` で `false` を返す。詳しい理由は[コンポーザー](./composer.md)に書いている。

指示を送った後、エージェントが動いている間（`generating`）は、送信のボタンを「停止」のボタンに替える。同じボタンの名前と働きを替えるので、フォーカスはボタンに残る。実行中も入力欄には書けるが、送らない。送信の後、返答が始まるまでの「送信中」も、`generating` で表す。

`branch` と `folder` の行は、指示がどこで実行されるかを伝える。どちらも省くと行を出さない。行は入力欄の上の決まった場所にあり、出し入れしない。ブランチを切り替える操作は持たない。使う側が、別の画面で切り替える。

添付した資料は、`above` に [Chip](./chip.md) を並べて、入力欄の上に置く。ファイル名の横の「×」で外せる。

入力欄の高さは、未入力のときは1行にし、入力した行の数に合わせて4行まで伸ばす。5行目からは高さを変えず、中をスクロールする（`max-h-[calc(4lh+1rem)]`）。4行を超えて伸びると、チャットの一覧を押し上げて、読む場所が狭くなるためである。`field-sizing` に対応しないブラウザーでも、改行の数から行数（1〜4行）を決めて伸ばす。ボタンは足元の行にあり、入力欄の幅を狭めないので、画面の幅によらず、送信と停止はアイコンだけの44px四方にする。名前は `aria-label` で「送信」「停止」と読み上げる。

指示は使う側で持つ。`value` と `onChange` で渡し、`onSubmit` の後に入力欄を空にするのも使う側で行う。入力を内部で持つ形（uncontrolled）は作らない。送信に失敗したときに入力を消さない判断が、使う側のものだからである。

| props | 値 | 決まり |
| --- | --- | --- |
| `value` | 文字列 | 入力中の指示 |
| `onChange` | `(value: string) => void` | 入力のたびに、新しい指示で呼ぶ |
| `onSubmit` | `(value: string) => void \| boolean \| Promise<void>` | 送るときに呼ぶ。空白だけのとき、生成中、`disabled` のときは呼ばない。送らなかったときは `false` を返す |
| `generating` | `true`、`false` | エージェントが動いている間は `true`。送信を停止に替え、Enter キーでも送らない |
| `onStop` | `() => void` | 「停止」を押したときに呼ぶ。`generating` を渡すときは必ず渡す |
| `above` | 要素 | 枠の中の、入力欄の上に置く内容。添付したファイルのチップ |
| `actions` | 要素 | 足元の左に置く補助の操作。アイコンだけのボタン、[ModelEffort](./model-effort.md)、[Popover](./popover.md) の開くボタン |
| `branch` | 文字列 | 作業しているブランチの名前。入力欄の上の行に、ブランチのアイコンと並べて出す。長いときは末尾を省く |
| `folder` | 文字列 | 作業しているフォルダ（プロジェクト）の名前。フォルダのアイコンと並べて出す |
| `notice` | 要素 | 枠のすぐ上に置く、送信の操作全体への知らせ。枠との間は、知らせの側で `mb-2` を空ける。知らせがないときも、読み上げの領域（`aria-live`）は置いたままにする |
| `sendDisabledWhenEmpty` | `true`、`false` | `true` のとき、入力が空か空白だけのあいだ、送信のボタンを押せなくする（既定は `false`。押せるままにして、押したときに入力欄へフォーカスを移す）。押せない理由は `placeholder` で伝わるときに使う。生成中の「停止」には効かない |
| `aria-label`、`aria-labelledby` | 文字列 | 入力欄の名前。ないと、開発時に `console.warn` で1回だけ知らせる |
| `className` | 余白と幅のクラス | 外側の配置だけに使う |
| `ref` | `Ref<HTMLTextAreaElement>` | 入力欄の要素を受け取る |

`placeholder`、`name`、`maxLength`、`disabled` のような `textarea` の標準の属性は、入力欄にそのまま渡す。`disabled` は枠全体を薄くし、送信のボタンも押せなくする。

```tsx
const [instruction, setInstruction] = useState("");
const [running, setRunning] = useState(false);

<PromptBox
  aria-label="エージェントへの指示"
  placeholder="エージェントに指示する"
  value={instruction}
  onChange={setInstruction}
  onSubmit={async value => {
    setRunning(true);
    try {
      await runAgent(value);
      setInstruction("");
    } finally {
      setRunning(false);
    }
  }}
  generating={running}
  onStop={stopAgent}
  above={
    <ul className="flex flex-wrap items-center gap-2" aria-label="添付したファイル">
      <li><Chip onRemove={removeFile} removeLabel="「Q3 board update.pdf」を外す">Q3 board update.pdf</Chip></li>
    </ul>
  }
  actions={
    <>
      <Button variant="ghost" size="icon" aria-label="ファイルを添付する">
        <PaperclipIcon aria-hidden="true" className="size-4 text-icon" />
      </Button>
      <ModelEffort models={models} model={model} onModelChange={setModel} effort={effort} onEffortChange={setEffort} />
    </>
  }
  branch="main"
  folder="plain-ui"
/>
```

## プロンプトボックスの作り方

枠線とフォーカスの輪は、入力欄ではなく枠に描く。入力欄のフォーカスは `:has(textarea:focus-visible)` で枠が読む。入力欄は `Textarea` を使わず、素の `textarea` に枠なしの見た目を付ける。`Textarea` は自分で枠線を持つためである。

送信の約束事（Enter キーの扱い、二重の送信の防止、空のとき、行数）は `components/composer/useComposerInput.ts` に置き、`Composer` と共有する。この共有の道具は、`components/index.ts` からは書き出さない。

作らない機能は、次の3つである。

- 添付のボタンと一覧：使う側が `actions` と `above` に置く
- モデルの選択：[ModelEffort](./model-effort.md) を `actions` に置く
- 「/」や「@」の候補：[コンポーザーパネル](./composer-panel.md)を `ref` で結ぶ
