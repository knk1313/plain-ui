# コンポーネント

このドキュメントでは、部品ごとの使い方と、通知や状態、表の見せ方を決める。

同じ役割のUIには、共通のコンポーネントを使う。見た目と操作の振る舞いをそろえ、画面ごとの違いは、必要な状態や文言で表す。

## 操作と入力

ボタンは操作の実行に、リンクはページの移動に使う。1つの画面やダイアログで最も重要な操作を1つ決め、主要なボタン（`bg-primary`）で示す。

入力欄には、関連付けたラベルを付ける。入力のエラーは、その入力欄のすぐ下に出し、どう直せばよいかを書く。入力を確かめる時機、エラーを消す時機、送信したときのエラーのまとめ、送信中と送信後の振る舞い、プレースホルダと初期値と補足の説明の使い分けは [form.md](./form.md) に書く。

必須の項目は、ラベルの後ろに「必須」と書いて示す。`*` のような記号だけで示さない。すべての項目が必須のフォームでは、「すべての項目が必須です。」とフォームの先頭に書き、項目ごとには付けない。

オンとオフの切り替えは、押した時点で反映するかどうかで、スイッチとチェックボックスを使い分ける。通知の設定のように、押した時点で反映し、保存のボタンが要らない切り替えには、スイッチを使う。フォームの中で、保存のボタンを押すまで反映しない選択と、一覧の行を選ぶことには、チェックボックスを使う。

アイコンは、文字と組み合わせる。ただし、「閉じる」「メニューを開く」のような、アイコンだけで操作が伝わるボタンは、アイコンだけのボタン（`size="icon"`）にしてよい。アイコンだけのボタンには、`aria-label` で名前を付ける。

### 選ぶ部品の使い分け

選択肢から1つ選ぶ部品は、選択肢の数と選び方で決める。

| 選択肢 | 部品 |
| --- | --- |
| 5個までで、見比べて選ぶ | ラジオボタン |
| 6〜15個 | `Select` |
| 16個以上か、名前で探して選ぶ | コンボボックス |

オンとオフを切り替える部品は、反映する時機で決める。押したらすぐに反映するものはスイッチにし、保存のボタンを押してから反映するものはチェックボックスにする。

### props

見た目は、propsで選ぶ。propsは、どのコンポーネントでも同じ名前と値にし、増やしすぎない。`disabled`、`type`、`aria-*` のような標準の属性は、そのまま受け取る。

| props | 値 | 決まり |
| --- | --- | --- |
| `variant`（ボタン） | `primary`、`secondary`、`ghost`、`muted`、`danger` | 省いたときは `secondary`。`primary` は1つの画面やダイアログに1つだけ。`muted` は、表の並べ替えの見出しのような補助的な操作に使い、`ghost` と同じ面に `muted-foreground` の文字で描く。`danger` は、画面に置くときも確認ダイアログの中でも、`secondary` の面に `danger-text` の文字で描く |
| `variant`（バナー、バッジ） | `interactive`、`danger`、`success`、`warning`、`info`、`inactive`、`neutral` | 状態の色のくくりに合わせる。`neutral` は状態を示さないときに使う |
| `size`（ボタン） | `sm`、`md`、`lg`、`icon`、`icon-sm` | 見た目の高さは、`sm` が32px、`md` が44px、`lg` が48px。どの値でも、押せる範囲を44px以上にする。`sm` は、見た目の外に押せる範囲を広げて44pxにする。`icon` はアイコンだけのボタンに使い、`aria-label` を必ず付ける。`icon-sm` は、入力欄の中のように44pxの見た目が収まらない場所に置くアイコンだけのボタンに使う。見た目は32px四方にし、押せる範囲は見えない領域で44×44pxに広げる |
| `disabled`（ボタン） | `true`、`false` | 押せなくする。`disabled` の属性ではなく `aria-disabled` で描き、フォーカスは止めたまま、押しても送信しても何もしない。押せない理由を近くに書き、`aria-describedby` で結ぶ（[interaction.md](./interaction.md) の押せない状態） |
| `pending`（ボタン） | `true`、`false` | 押した後の処理中を示す。`true` の間は、スピナーと `pendingLabel` を出し、`aria-busy` を付け、押しても送信しても何もしない。`disabled` にはせず `aria-disabled` にし、押したボタンからフォーカスを外さない。処理を持つボタンには、処理していない間も `false` を渡す。渡すと、2つの文言の長いほうで幅を保つ（[interaction.md](./interaction.md) の INTERACTION-014） |
| `pendingLabel`（ボタン） | 文字列 | 処理中の文言。「保存中」のように、何をしているかを書く。省いたときは「処理中」 |
| `className` | 余白と幅のクラス | `mt-4`、`w-full` のような外側の配置だけに使う。色や角の丸みのような、部品の見た目は上書きしない。ただし、`Skeleton` の大きさ（`h-4 w-48` のような高さと幅）と、表のセルの揃えと折り返し（`text-center`、`whitespace-nowrap` など）は、`className` で渡してよい。どちらも使う場所ごとに変わり、propsにすると数が増えすぎるためである |

```tsx
<Button variant="primary">保存する</Button>
<Button variant="danger">削除する</Button>
<Button variant="ghost" size="icon" aria-label="閉じる"><XIcon className="size-4" /></Button>
<Banner variant="warning">容量が残りわずかです。</Banner>
```

### 閉じるボタン

ダイアログ、ドロワー、バナー、トーストを閉じる「閉じる」のボタンは、`CloseButton` で置く。入力や編集のダイアログ（`Dialog`）とドロワー（`Drawer`）は、`CloseButton` を内蔵するので、使う側では置かない。`Button` の `ghost`・`icon` に、`×` のアイコン（`XIcon`）を入れた部品である。押せる範囲は44pxで、名前（`aria-label`）は既定で「閉じる」になる。名前の付け忘れや、アイコンの大きさの違いが起きないように、`Button` で組み立てずにこの部品を使う。

| props | 値 | 決まり |
| --- | --- | --- |
| `aria-label` | 文字列 | 読み上げの名前。省いたときは「閉じる」。1つの画面に閉じるボタンが2つ以上あり、何を閉じるかを言い分けたいときだけ、「通知を閉じる」のように渡す |
| `size` | `md`、`sm` | 省いたときは `md`（見た目も押せる範囲も44px）。`sm` は見た目を32pxにし、押せる範囲は見えない領域で44pxに広げる。検索欄の消すボタンのように、入力欄の中に置くときだけ使う |
| `onClick` など | `button` の標準の属性 | そのまま受け取る。`type` は省くと `button` になる |
| `className` | 余白と幅のクラス | 外側の配置だけに使う |

`variant`、`children` は受け取らない。色とアイコンは、どこに置いても同じにする。

```tsx
<CloseButton onClick={() => setOpen(false)} />
<CloseButton aria-label="通知を閉じる" onClick={dismiss} />
```

### ラベル、エラー、補足の説明

入力欄のラベル、エラー、補足の説明は、`Field` で入力欄と組にする。`Field` は、ラベル、入力欄、エラー、補足の説明の順に縦に並べ、ラベルを `htmlFor` で、エラーと補足の説明を `aria-describedby` で入力欄に結び付ける。入力欄は `children` に1つ渡し、`id`、`required`、`aria-invalid`、`aria-describedby` は `Field` が付ける。

| props | 値 | 決まり |
| --- | --- | --- |
| `id` | 文字列 | 入力欄の `id`。エラーの `id` は `<id>-error`、補足の説明の `id` は `<id>-description` になる |
| `label` | 文字列 | ラベルの文字 |
| `required` | `true`、`false` | ラベルの後ろに「（必須）」と書き、入力欄にも `required` を付ける。省いたときは、入力欄に直に付けた値を使う |
| `error` | 文字列 | どう直せばよいかを書いたエラー。渡している間、入力欄の下に出し、入力欄に `aria-invalid` を付けて `aria-describedby` から指す。省くと、どちらも外す。出す時機と消す時機は [form.md](./form.md) に書く |
| `description` | 文字列 | 入力の形式や、入れなかったときの挙動のような、ラベルから分からないことを書いた補足の説明。エラーの下に出し、`aria-describedby` から指す。エラーを消しても残す |
| `className` | 余白と幅のクラス | 外側の配置だけに使う |

入力欄に直に付けた `aria-describedby` は残し、その後ろにエラーと補足の説明の `id` を足す。

エラーの文言は、`FieldError` が描く。色だけでなくアイコンでも示す。`FieldError` の外側は `aria-live="polite"` の領域で、エラーがないときも空のまま置いておく。入力欄から離れたときや入力中に出た・変わった・消えたエラーを、控えめに読み上げる。囲んでいる `form` を送信したときは、次に入力するまで読み上げを止め、エラーのまとめ（`role="alert"`）と二重にしない（[form.md](./form.md) の「エラーと読み上げ」）。

| props（`FieldError`） | 値 | 決まり |
| --- | --- | --- |
| `id` | 文字列 | エラーの文言に付く `id`。入力欄の `aria-describedby` から指す |
| `children` | 文字列 | エラーの文言。ないときは省き、空の読み上げの領域だけを出す |
| `className` | 余白と幅のクラス | 外側の読み上げの領域に付く。空の領域に高さを出さないよう、余白を付けるときは、中の文言に付く `*:mt-2` のように渡す |

`Field` を使えない入力欄（`Checkbox` など）では、`FieldError` を直に置く。`error &&` で出し分けず、いつも置いて `children` だけを替える。出し分けると、読み上げの領域が文言と一緒に後から入り、読み上げられないことがある。

```tsx
<Field id="folder-name" label="フォルダ名" required error={error} description="255文字以内で入力してください。">
  <Input
    value={name}
    onChange={e => {
      setName(e.target.value);
      // エラーが出ている間だけ、入力中にも確かめ直す（form.md）
      if (error) setError(validateName(e.target.value));
    }}
    onBlur={() => setError(validateName(name))}
  />
</Field>
```

### 複数行の入力欄

コメントや説明のような、複数行の文章の入力には `Textarea` を使う。枠線、フォーカス、無効、エラーの見た目は `Input` と同じにする。ラベルとエラーは、`Input` と同じく `Field` で結び付ける。

高さは、入力に合わせて伸ばし（`field-sizing: content`）、最大の高さ（`max-h-60`、240px）を超えたら中をスクロールする。最小の高さは3行（`min-h-24`）にする。`field-sizing` に対応しないブラウザでは、`rows` の行数の固定の高さになり、あふれた分は中をスクロールする。どちらのブラウザでも、縦方向だけ大きさを変えられる（`resize-y`）。

| props | 値 | 決まり |
| --- | --- | --- |
| `rows` | 数値 | 省いたときは3。`field-sizing` に対応しないブラウザでの高さになる。対応するブラウザでは、高さは入力に合わせて決まる |
| `className` | 余白と幅のクラス | 外側の配置だけに使う |

`disabled`、`required`、`maxLength`、`aria-*` のような `textarea` の標準の属性は、そのまま受け取る。

```tsx
<Field id="comment" label="コメント" error={error}>
  <Textarea
    value={comment}
    onChange={e => {
      setComment(e.target.value);
      // エラーが出ている間だけ、入力中にも確かめ直す（form.md）
      if (error) setError(validateComment(e.target.value));
    }}
    onBlur={() => setError(validateComment(comment))}
  />
</Field>
```

### セレクト

決まった選択肢から1つを選ぶ入力欄は、`Select` で置く。ネイティブの `<select>` をそのまま使い、選択肢は `<option>` で渡す。閉じた状態の見た目（枠線、高さ、角の丸み、フォーカス、エラー）は `Input` とそろえ、右端の下向きの矢印はアイコンで描く。

開いた選択肢のリストは、`appearance: base-select` に対応するブラウザーでだけ、メニューと同じ面（`bg-popover`、`rounded-lg`、`shadow-md`）で描く。対応しないブラウザーでは、OSの既定のリストのままにする。どちらでも、キーボードの操作と読み上げはブラウザーに任せ、自作のリストボックスは作らない。

| props | 値 | 決まり |
| --- | --- | --- |
| `value`、`defaultValue`、`onChange`、`name`、`required`、`disabled`、`aria-*` | `select` の標準の属性 | そのまま `select` に渡す。`multiple` と `size` は受け取らない |
| `children` | `<option>`（`<optgroup>` も可） | 選択肢。`<option>` の中には文字だけを書く |
| `placeholder` | 文字（例：`"選択してください"`） | まだ選んでいないときに出す文字。渡すと、選べない空の選択肢（`<option value="" disabled>`）を先頭に置く。`value` も `defaultValue` も渡さないときは、空の選択肢を選んだ状態で始める。空の選択肢を選んでいる間は、文字を `text-muted-foreground` にする |
| `className` | 余白と幅のクラス | `select` ではなく、矢印のアイコンを含む外側の要素に付く |

空の選択肢は、使う側で `<option value="">` を書かず、`placeholder` で置く。`required` のときは、空の選択肢のまま送ると、ブラウザーの検査で未入力になる。空の選択肢は選べないので、一度選んだ後に未選択へは戻せない。選ばないことを許す項目は、`placeholder` ではなく、「指定しない」のような選べる選択肢を置く。

制御するときは、まだ選んでいない値を `""` で持つ。`value` が `""` の間は、空の選択肢を出す。

ラベルとエラーは、`Input` と同じく `Field` で組にする。

```tsx
<Field id="folder" label="保存先のフォルダ" required error={folderError}>
  <Select placeholder="選択してください" value={folder} onChange={e => setFolder(e.target.value)}>
    <option value="minutes">議事録</option>
    <option value="specs">仕様書</option>
    <option value="reports">週次の報告</option>
  </Select>
</Field>
```

### コンボボックス

16個以上の選択肢から1つを選ぶ入力欄と、名前で探して選ぶ入力欄は、`Combobox` で置く。入力した語で候補を絞り、候補の中から1つを選ぶ。閉じた状態の見た目は `Select` とそろえ、開いた候補の一覧は `Select` の開いたリストと同じ面（`bg-popover`、`rounded-lg`、`shadow-md`）で描く。

候補の一覧は、入力欄を押したとき、下矢印キー（上矢印キー）を押したとき、文字を入力したときに開く。フォーカスは入力欄に置いたまま、上下の矢印キーで候補を移り（端では反対の端へ回る）、Enterキーで選ぶ。Escキーは、一覧だけを閉じ、入力した文字を取り消す。かな漢字の変換中は、矢印キー、Enterキー、Escキーを変換に任せ、確定してから絞る。入力欄から離れたときは、候補にない文字を残さず、選んでいる候補の名前に戻す。文字を消して離れたときは、選ぶのをやめる。

| props | 値 | 決まり |
| --- | --- | --- |
| `options` | `{ value: string; label: string }` の配列 | 候補。並べた順に出す。`label` は一覧と入力欄に出し、絞り込みにも使う |
| `value`、`defaultValue` | `value` の文字列か `null` | 選んでいる候補。`null` は何も選んでいない。`value` を省いたときは、部品の中に持つ |
| `onChange` | `(value: string \| null) => void` | 選んだ候補が変わったときに呼ぶ。文字を消して離れたときは `null` で呼ぶ |
| `filter` | `(option, query) => boolean` | 候補の絞り方。省いたときは、名前の部分一致（全角と半角、大文字と小文字を区別しない）。語が空のときは、呼ばずにすべての候補を出す |
| `emptyMessage` | 文字列 | 合う候補が0件のときに、一覧に出す文。読み上げにも伝える。省いたときは「一致する候補がありません。」 |
| `name` | 文字列 | フォームで、選んだ候補の `value` を送る名前。入力欄の文字は送らない |
| `aria-label`、`aria-labelledby` | 文字列 | 名前。`Field` で包まないときに付ける。名前がないと、開発時に `console.warn` で1回だけ知らせる |
| `className` | 余白と幅のクラス | 入力欄ではなく、矢印のアイコンを含む外側の要素に付く |

`placeholder`、`disabled`、`required`、`aria-*` のような `input` の標準の属性は、そのまま入力欄に渡す。ラベルとエラーは、`Input` と同じく `Field` で組にする。

```tsx
<Field id="assignee" label="担当者" required error={assigneeError}>
  <Combobox
    name="assignee"
    options={members.map(member => ({ value: member.id, label: member.name }))}
    value={assignee}
    onChange={setAssignee}
  />
</Field>

<Combobox
  aria-label="担当者"
  options={options}
  // 名前の読みでも探せるようにする
  filter={(option, query) => option.label.includes(query) || readingOf(option.value).startsWith(query)}
/>
```

### スイッチ

押した時点で反映するオンとオフの切り替えは、`Switch` で置く。`<button role="switch" aria-checked>` で作り、フォームで送る入力にはしない。オンとオフは、溝の色だけでなく、つまみの位置と色でも示す。オンとオフで幅は変えない。

状態は使う側で持つ。保存した値を `checked` に渡し、`onChange` で設定を保存する。名前は、`Label` の `htmlFor` に `Switch` の `id` を渡して結ぶ。ラベルを押しても切り替わる。見えるラベルを置けないときは、`aria-label` を付ける。どちらもないときは、開発時に `console.warn` で1回だけ知らせる。

| props | 値 | 決まり |
| --- | --- | --- |
| `checked` | `true`、`false` | オンか |
| `onChange` | `(checked: boolean) => void` | 押したときに、切り替えた後の値で呼ぶ。`disabled` のときと、`onClick` で `preventDefault()` したときは呼ばない |
| `id` | 文字列 | `Label` の `htmlFor` と同じ値にする |
| `className` | 余白のクラス | 外側の配置だけに使う。幅と色は上書きしない |

見た目の溝は44×24pxで、押せる範囲は見えない領域で44×44pxに広げる。ラベルと横に並べる行は、`flex min-h-11 items-center` にして44pxの高さを取る。ラベルが折り返しても、スイッチをラベルの1行目に揃えるよう、スイッチはラベルと同じ文字の大きさと行間（`text-sm leading-tight`）の、1行の高さ（`h-lh`）の枠に入れ、その中で中央に置く（[layout.md](./layout.md) の「並びの揃え」）。

```tsx
const [notifyEmail, setNotifyEmail] = useState(settings.notifyEmail);

<div className="flex min-h-11 items-center">
  <div className="flex flex-1 items-start justify-between gap-4">
    <Label htmlFor="notify-email">メールで通知する</Label>
    <span className="flex h-lh shrink-0 items-center text-sm leading-tight">
      <Switch
        id="notify-email"
        checked={notifyEmail}
        onChange={checked => {
          setNotifyEmail(checked);
          saveSettings({ notifyEmail: checked });
        }}
      />
    </span>
  </div>
</div>
```

### ラジオボタン

ラジオボタンは、`RadioGroup` の中に `Radio` を並べて置く。`RadioGroup` は `<fieldset>` と `<legend>` でグループに名前を付け、`name` と選択を子の `Radio` に配る。`Radio` はネイティブの `<input type="radio">` を使い、丸と文言を `label` で包んで、行の全体を押せる範囲（高さ44px以上）にする。矢印キーでの移動はブラウザに任せる。

| 部品 | props | 値 | 決まり |
| --- | --- | --- | --- |
| `RadioGroup` | `legend` | 文字列 | グループの名前。読み上げで、何の選択かが伝わる |
| `RadioGroup` | `name` | 文字列 | 送信するときの名前。子の `Radio` に配る |
| `RadioGroup` | `value`、`onChange` | 文字列、`(value: string) => void` | 選択を使う側で持つときに渡す。`Radio` を選ぶと、その `value` で `onChange` を呼ぶ |
| `RadioGroup` | `defaultValue` | 文字列 | 選択を使う側で持たないときの、初めの選択 |
| `RadioGroup` | `required` | `true`、`false` | `legend` の後ろに「（必須）」と書き、`Radio` に `required` を付ける |
| `RadioGroup` | `error` | 文字列 | どう直せばよいかを書いたエラー。渡している間だけ、グループの下に出し、`aria-describedby` から指して、`Radio` に `aria-invalid` を付ける。ないときは省く |
| `RadioGroup` | `disabled` | `true`、`false` | すべての `Radio` を押せなくする（`<fieldset disabled>`） |
| `Radio` | `value` | 文字列 | 送信する値。グループの中で重ならない値にする |
| `Radio` | `disabled` | `true`、`false` | その選択肢だけを押せなくする |
| `RadioGroup`、`Radio` | `className` | 余白と幅のクラス | 外側の配置だけに使う。`Radio` では、丸と文言を包む `label` に付く |

```tsx
<RadioGroup legend="公開範囲" name="visibility" value={visibility} onChange={setVisibility} required error={error}>
  <Radio value="private">自分だけ</Radio>
  <Radio value="team">チームのメンバー</Radio>
  <Radio value="public">リンクを知っている全員</Radio>
</RadioGroup>
```

### ボタンの見た目のリンク

「ドキュメントを作成する」のような、ボタンの見た目でページへ移動する操作は、`LinkButton` で置く。`<a>` を出し、`variant` と `size` は `Button` と同じ名前と値にする（上の props の表）。見た目のクラスは `Button` と共有する。`<a>` に `Button` のクラスを写したり、`Button` の `onClick` で移動したりしない（[ボタンとリンクを取り違えない](#ボタンとリンクを取り違えない)）。

ルーターのリンク（Next.js の `Link` など）を使うときは、`asChild` を付け、リンクの要素を1つだけ子に渡す。部品は `<a>` を出さず、子の要素に見た目と props を渡す。`href` は子の要素に書く。

| props | 値 | 決まり |
| --- | --- | --- |
| `href` | 文字列 | 移動先のURL。`asChild` のときは書かず、子の要素に渡す |
| `variant`、`size` | `Button` と同じ | 省いたときは `secondary` の `md`。`size="icon"` のときは `aria-label` を必ず付ける |
| `asChild` | `true` | 子の要素1つに、見た目と props を渡す。子の要素は `<a>` を出すものにする |

```tsx
<LinkButton href="/documents/new" variant="primary"><PlusIcon aria-hidden="true" className="size-4" />ドキュメントを作成する</LinkButton>
<LinkButton asChild><Link href="/trash">ゴミ箱</Link></LinkButton>
```

### 本文の中のリンク

本文の中の文字のリンクは、`TextLink` で置く。`interactive` の色、下線、訪問済みの色を付ける（[color.md](./color.md) の「本文の中のリンクを色だけで区別しない」）。文字の大きさは周りの本文に合わせる。ナビゲーション、ボタンの形のリンク、カード全体のリンク、一覧のリンクには使わない。

外部のサイトへのリンクには `external` を付ける。新しいタブで開き、文言の後ろに印のアイコンを付け、読み上げでは「（新しいタブで開く）」と伝える。ルーターのリンクを使うときは、`LinkButton` と同じく `asChild` を付ける。

| props | 値 | 決まり |
| --- | --- | --- |
| `href` | 文字列 | 移動先のURL。`asChild` のときは書かず、子の要素に渡す |
| `external` | `true` | 外部のサイトへのリンクに付ける。`target` と `rel` は部品が付ける |
| `asChild` | `true` | 子の要素1つに、見た目と props を渡す。子の要素は `<a>` を出すものにする |

```tsx
<p>リンクを知っている人も閲覧できます。<TextLink href="/help/share">共有の設定について</TextLink>を確かめてください。</p>
<p>アイコンは<TextLink href="https://lucide.dev/" external>Lucideのアイコンの一覧</TextLink>から選ぶ。</p>
<p>消したドキュメントは<TextLink asChild><Link href="/trash">ゴミ箱</Link></TextLink>から戻せます。</p>
```

### 本文へ移動のリンク

共通のナビゲーションを飛ばすリンク（[a11y.md](./a11y.md) の「本文へ移動」）は、`SkipLink` で置く。ふだんは見えず、フォーカスしたときだけ画面の左上に出る。文言は「本文へ移動」に固定する。

置く場所と移動先は、使う側の共通レイアウトで決める。ページの先頭（`Header` より前）に置き、`href` に本文の領域（`main`）の `id` を `#` 付きで渡す。`Header` には含めない。

| props | 値 | 決まり |
| --- | --- | --- |
| `href` | `#` で始まる文字列 | 移動先の `main` の `id`。`main` に同じ `id` を付ける |

```tsx
<SkipLink href="#main" />
<Header brand="Plain Docs" nav={<Nav />} />
<main id="main" tabIndex={-1} className="outline-none">…</main>
```

`main` には `tabIndex={-1}` を付け、移った後にフォーカスを受けられるようにする。URLの `#` の後ろで画面を切り替えるアプリでは、`#main` に移ると画面が変わる。`onClick` で移動を止め（`preventDefault`）、`main` にフォーカスを移す。

### チェックボックス

オンとオフを選ぶ項目（同意、通知の設定）と、一覧の複数選択は、`Checkbox` で置く。中身はネイティブの `<input type="checkbox">` で、キーボードの操作（Tabキーで移り、スペースキーで切り替える）と読み上げは、ブラウザに任せる。

見た目の箱は20px（`rounded-sm`）にし、押せる範囲は、箱の外へ見えない領域で広げて44×44pxにする（`Button` の `sm` と同じ形）。並びの大きさは見た目の箱のままなので、表の行に置いても、行がほかの表より高くならない。ラベルの文字を渡すと、文字を44pxの行の中央に置き、箱をその行の中央に並べる。文字を押しても切り替わる。ラベルの文字は1行に収まる短い文言にし、補足はチェックボックスの外に書く。

押せる範囲は、箱の上下左右に12pxずつはみ出す（ラベルの文字と組み合わせたときは、左にだけはみ出す）。ほかの押せる要素や、入れ物の端（`overflow-hidden` の枠）に12px以内で寄せない。表のセルの `px-4` は、そのまま足りる。

表の行の選択のように、ラベルの文字を置かないときは、`aria-label` で何を選ぶのかを書く（「週次の定例の議事録を選ぶ」）。複数行の文章の横に置くときは、[layout.md](./layout.md) の「並びの揃え」に従い、アイコンと同じく1行目の高さの枠（`h-lh`）に入れて1行目に揃え、`aria-labelledby` で1行目を指す。

| props | 値 | 決まり |
| --- | --- | --- |
| `children` | ラベルの文字 | 1行に収まる短い文言にする。省くときは、`aria-label` か `aria-labelledby` を必ず付ける |
| `indeterminate` | `true`、`false` | 一部だけ選んだ状態にし、チェックの代わりに横線を出す。一覧の「すべて選ぶ」で、選んだ行が一部だけのときに使う。押しても渡した値のままなので、`onChange` で選んだ行と一緒に変える。省いたときは `false` |
| `checked`、`defaultChecked`、`onChange`、`disabled`、`aria-invalid`、`aria-describedby` | 標準の属性 | `input` にそのまま渡す。エラーは、チェックボックスのすぐ下に `FieldError` をいつも置いて出し、`aria-describedby` で結び付ける（[form.md](./form.md)）。押せない状態は全体を薄くし、押せない理由を近くに書く（[interaction.md](./interaction.md)） |
| `className` | 余白と幅のクラス | ラベルの文字を渡したときは `label` に、省いたときは20pxの箱の枠に付ける |

```tsx
<Checkbox checked={agreed} onChange={e => setAgreed(e.target.checked)} aria-invalid={!!error || undefined} aria-describedby={error ? "terms-error" : undefined}>
  利用規約に同意する
</Checkbox>
<FieldError id="terms-error">{error}</FieldError>

// 表の「すべて選ぶ」と、行の選択
<Checkbox aria-label="すべて選ぶ" checked={all} indeterminate={some} onChange={toggleAll} />
<Checkbox aria-label={`${row.title}を選ぶ`} checked={selected.has(row.id)} onChange={() => toggle(row.id)} />
```

### ツールチップ

アイコンだけのボタンの名前や、短い補足を目で見る人にも示すときは、`Tooltip` で対象を包む。マウスを乗せてから0.5秒後と、キーボードでフォーカスしたときにすぐ出す。マウスを離してから0.1秒後と、フォーカスが外れたとき、Escキーを押したときに消える。ツールチップの上へマウスを移しても消えないので、文字を拡大して読める（WCAG 1.4.13）。

ツールチップの文字は、対象の `aria-describedby` で結ぶ。アイコンだけのボタンでは、`aria-label` と同じ文字を `content` に渡す。

| props | 値 | 決まり |
| --- | --- | --- |
| `content` | 文字列 | 出す文字。名前か1文の短い補足にする。押せるものや大事な情報は入れない（タッチの画面では見えない） |
| `children` | 要素を1つ | 対象。`Button` のように、受け取った props を DOM の要素へそのまま渡す部品にする。`aria-describedby`、`onFocus`、`onBlur`、`onPointerEnter`、`onPointerLeave`、`style` を渡していれば、ツールチップの分と両方が効く |

```tsx
<Tooltip content="共有する">
  <Button variant="ghost" size="icon" aria-label="共有する"><ShareIcon aria-hidden="true" className="size-4" /></Button>
</Tooltip>
```

ツールチップは `popover="manual"` で最前面の層に出し、`z-index` は付けない。`popover="auto"` で出すと、開いているメニューがツールチップを出すたびに閉じてしまうためである。`popover="hint"` は、対応していないブラウザがあるため使わない。Escキーは、ツールチップが出ている間はツールチップだけを消し、ダイアログには伝えない。もう一度押すと、ダイアログが閉じる。

置き方は[メニューの作り方](#メニューの作り方)と同じく、CSSのanchor positioningで対象の真下の中央に置き（`position-area: block-end`）、下に入りきらないときは上に出す（`position-try-fallbacks: flip-block`）。anchor positioningに対応していないブラウザでは、出したときに、対象の位置から計算して置く。計算の処理（`lib/anchor.ts`）は、メニュー、ポップオーバーと共有する。

### 検索欄

一覧の検索の語は、`SearchField` で入力する。左に虫眼鏡のアイコンを、入力があるときだけ右に消すボタン（`CloseButton` の `sm`、名前は「検索語を消す」）を出す。消すボタンの見た目は入力欄の枠の内側に収め、押せる範囲だけを見えない領域で44pxに広げる。ブラウザーの既定の消すボタンは隠す。見た目は `Input` とそろえる。

`SearchField` は `<form role="search">` で囲み、ページの中で検索の場所として見つけられるようにする。Enter キーでのフォームの送信は部品が止めるので、`onSubmit` は書かなくてよい。

部品は、入力中の語を中に持ち、確定した語だけを `onChange` で知らせる。既定では、入力が止まってから約0.3秒待って知らせる。結果を出すのに時間がかかる一覧では、`searchOn="enter"` にして Enter キーで知らせる。どちらの形でも、Enter キーを押すとすぐに知らせ、消すボタンと Esc キーで消すとすぐに空の語で知らせる。かな漢字の変換中は知らせない。

URLとの結び付けは、使う側で行う（[list.md](./list.md) の「一覧の状態とURL」）。`value` にはURLのクエリ（`q`）から読んだ値を渡し、`onChange` でクエリを書き換える。入力のたびに履歴が増えないように、URLは置き換える（`replace`）。語を変えたときは、`page` をクエリから外す。

| props | 値 | 決まり |
| --- | --- | --- |
| `value` | 文字列 | 確定した検索の語。URLのクエリから読んだ値を渡す。戻るボタンなどで外から変わったときは、入力欄もその値にそろえる |
| `onChange` | `(value: string) => void` | 語が確定したときに呼ぶ。確定した語と同じなら呼ばない |
| `searchOn` | `input`、`enter` | 知らせる時機。省いたときは `input`（入力のたびに待って知らせる） |
| `delay` | ミリ秒の数値 | `searchOn` が `input` のときに、入力が止まってから知らせるまでの時間。省いたときは `300` |
| `aria-label`、`aria-labelledby` | 文字列 | 検索欄の名前。見える見出しやラベルがなければ `aria-label` を付ける。名前がないと、開発時に `console.warn` で1回だけ知らせる |
| `className` | 余白と幅のクラス | 外側の配置だけに使う |

`placeholder`、`name`、`disabled` のような `input` の標準の属性は、そのまま受け取る。プレースホルダは、名前の代わりにしない（[入力欄をプレースホルダだけにしない](#入力欄をプレースホルダだけにしない)）。

```tsx
const q = searchParams.get("q") ?? "";

<form role="search">
  <SearchField
    aria-label="ドキュメントを検索"
    placeholder="タイトルで検索"
    value={q}
    onChange={value =>
      setSearchParams(
        prev => {
          const next = new URLSearchParams(prev);
          if (value) next.set("q", value);
          else next.delete("q");
          next.delete("page");
          return next;
        },
        { replace: true },
      )
    }
  />
</form>
```

### 日付カレンダー

月の日付を並べて1日を選ぶ入力は、`Calendar` で置く。月の日付を表（`role="grid"`）に並べ、矢印キーで日を移る。単体で置く部品で、入力欄と組み合わせる日付ピッカーは、まだない。

選択は使う側で持つ。保存した日付を `value` に渡し、`onChange` で受け取った日付を保存する。どの月を見ているかは部品の中に持ち、`value` が外から変わったときは、その日の月を出す。日付は `Date` で受け渡し、時刻は見ない。`onChange` には、その日の0:00の `Date` を渡す。

今日は枠線と `aria-current="date"` で、選んだ日は `primary` の面と `aria-selected` で示す。日のボタンの読み上げの名前は「2026年11月24日」の形にする（[writing.md](./writing.md) の「日付、数値、単位」）。月の外の日は描かない。

`min` と `max` の外の日は押せなくし、矢印キーでも範囲の端で止める。選べる日のない月へは移らない。選べる範囲は、カレンダーの近くの補足の説明でも書く（「2026年12月1日から選べます。」）。押せない日が並ぶだけでは、なぜ押せないかが伝わらない（[interaction.md](./interaction.md) の INTERACTION-022）。

| props | 値 | 決まり |
| --- | --- | --- |
| `value` | `Date`、`null` | 選んだ日。まだ選んでいないときは `null` |
| `onChange` | `(date: Date) => void` | 日を押したとき（Enter キーと Space キーを含む）に、その日で呼ぶ。矢印キーで移っただけでは呼ばない |
| `min`、`max` | `Date` | 選べる最初の日と最後の日。省いた側は制限しない |
| `weekStartsOn` | `0`、`1` | 週の始まりの曜日。`0` が日曜、`1` が月曜。省いたときは日曜（日本の既定）。1つのアプリの中では、すべてのカレンダーで同じ値にする。利用者が設定で選べるアプリなら、その設定の値を渡す |
| `aria-label`、`aria-labelledby` | 文字列 | 何の日付を選ぶかの名前（「公開日」など）。見える見出しがあれば `aria-labelledby` で結ぶ。渡すと、カレンダーの全体を `role="group"` にする |
| `className` | 余白のクラス | 外側の配置だけに使う |

幅は、44pxの日を8pxずつ離した7列で、356pxになる。390pxの画面でも、外周の16pxの余白の内側に収まる。

```tsx
const [publishDate, setPublishDate] = useState<Date | null>(document.publishDate);

<div className="space-y-2">
  <p id="publish-date" className="text-sm font-medium">公開日</p>
  <p className="text-sm text-muted-foreground">2026年12月1日から選べます。</p>
  <Calendar aria-labelledby="publish-date" value={publishDate} onChange={setPublishDate} min={new Date(2026, 11, 1)} />
</div>
```

### チップ

使う人が選んだ条件や、付けたタグは、`Chip` で示す。一覧の上の「かけている絞り込み」に使う（[list.md](./list.md) の「絞り込み」）。状態を示すだけで押せないものは、チップにせず、バッジにする（[バッジ](#バッジ)）。

外す操作があるときは、`onRemove` と `removeLabel` を渡し、文字の右に外すボタンを出す。外すボタンの名前（`removeLabel`）には、何を外すかを書く（「「状態：共有中」の絞り込みを外す」）。同じ形のボタンが並ぶため、「外す」や「閉じる」だけでは、読み上げでどのチップのボタンか分からない。

チップの見た目の高さは32px（`Button` の `sm` と同じ）、角の丸みは `rounded-md` にする。外すボタンは、見た目を24px（`rounded-sm`）にし、押せる範囲は見えない領域で44×44pxに広げる。`CloseButton`（44px）は使わない。チップが44pxの高さになり、並べたときに一覧の上を広く取るためである。チップの間は `gap-2` で離し、隣のチップのボタンと押せる範囲が重ならないようにする。

文字は折り返さない。チップの幅が親の幅に収まらないときは、末尾を省く（`…`）。外すボタンの名前には、省かない文字を書く。

チップを消すのは使う側で、消した後のフォーカスも使う側で移す。次のチップの外すボタンへ、なければ「絞り込み」のボタンのような、操作を続けられる場所へ移す（[a11y.md](./a11y.md) の A11Y-006）。

| props | 値 | 決まり |
| --- | --- | --- |
| `children` | 文字 | チップの文字。絞り込みなら「状態：共有中」のように、項目と値を書く |
| `onRemove` | `() => void` | 外すボタンを押したときに呼ぶ。省くと、外すボタンを出さない |
| `removeLabel` | 文字列 | 外すボタンの名前。`onRemove` を渡すときは必ず渡す（型で求める） |
| `className` | 余白と幅のクラス | 外側の配置だけに使う |

`title`、`id` のような `span` の標準の属性は、そのまま受け取る。

```tsx
<ul className="flex flex-wrap items-center gap-2" aria-label="かけている絞り込み">
  <li>
    <Chip onRemove={() => removeFilter("status")} removeLabel="「状態：共有中」の絞り込みを外す">状態：共有中</Chip>
  </li>
  <li>
    <Chip onRemove={() => removeFilter("folder")} removeLabel="「フォルダ：自分のドキュメント」の絞り込みを外す">フォルダ：自分のドキュメント</Chip>
  </li>
  <li><Button variant="muted" size="sm" onClick={clearFilters}>すべて解除</Button></li>
</ul>
```

## 通知と状態

通知と状態は、次のコンポーネントで示す。入力のエラーと、対応が必要な通知は、利用者が確かめられる位置に残す。

### バナー

画面や区画に関わる注意、エラー、お知らせを、その文脈の中で伝える。画面の上部か、関係する区画の上に置き、状態の色の `-surface` で塗る。

```tsx
<div role="status" className="flex items-start gap-2 rounded-md bg-warning-surface p-4 text-warning-surface-foreground">
  <span className="flex h-lh items-center"><TriangleAlertIcon className="size-4 text-warning-surface-icon" /></span>
  <p>容量が残りわずかです。不要なファイルをゴミ箱に移動してください。</p>
</div>
```

### バッジ

共有中や下書きのような、対象の状態を短く示す。対象の名前のそばに置く。

バッジの色は、[シナリオ](./scenario.md)の目的に照らして決める。どのバッジも、状態の色の `-surface` で塗る。目的にまだ届いていない状態（書き終えていない下書きなど）は、灰色の `inactive` で塗る。目的に届いた状態や、利用者に知らせたい状態は、`info` や `success` のような、意味に合うくくりで塗る。

バッジは状態を示すだけで、押せない。使う人が選んだ絞り込みの条件や、付けたタグは、チップ（`Chip`）で示す。チップは、押して選んだり、消すボタンで外したりできる（[チップ](#チップ)）。

```tsx
<span className="rounded-sm bg-inactive-surface px-2 py-1 text-xs text-inactive-surface-foreground">下書き</span>
<span className="rounded-sm bg-info-surface px-2 py-1 text-xs text-info-surface-foreground">共有中</span>
```

### トースト

「保存しました。」のような、操作の完了を短く知らせる。画面の右下（768px未満では下の中央）に出し、5秒で消す。「元に戻す」のような操作を含むトーストは、10秒にする。トーストにマウスを乗せているときと、フォーカスがあるときは、消えるまでの時間を止める。どのトーストにも、すぐに閉じられる「閉じる」ボタンを付ける。

トーストは、`ToastProvider` と `useToast()` で出す。画面の共通レイアウトを `ToastProvider` で包み、その中の部品で `useToast()` が返す関数を呼ぶ。位置、時間、並べ方、読み上げは部品が受け持つ。

| 引数 | 値 | 決まり |
| --- | --- | --- |
| `message` | 文字列 | 操作の完了を伝える短い文（「保存しました。」）。[writing.md](./writing.md) の書き方に従う |
| `options.action` | `{ label, onClick }` | 「元に戻す」のような操作。渡すと、操作のボタンを付け、消えるまでの時間を10秒にする。押すと `onClick` を呼んでから閉じる |

```tsx
<ToastProvider>
  <App />
</ToastProvider>

// App の中の部品
const toast = useToast();
toast("保存しました。");
toast("ゴミ箱に移動しました。", { action: { label: "元に戻す", onClick: restore } });
```

複数出したときは、新しい順に上から縦に並べる。並べるのは3件までにし、超えたら古いものから消す。どれか1つにマウスやフォーカスが乗っている間は、すべてのトーストの時間を止める。1つだけ止めると、ほかのトーストが消えて、乗せているトーストの位置が動くためである。

フォーカスが乗っているトーストを閉じたら（「閉じる」ボタン、操作のボタン、時間切れのどれでも）、部品がフォーカスを移す。次のトースト（1つ下、一番下だったときは1つ上）があれば、その「閉じる」ボタンへ移す。なければ、トーストに移る前にフォーカスがあった要素へ戻す。その要素がもうページにないときは、`body` に落とさず、使う側の `<main>` へ移す（フォーカスできなければ、移している間だけ `tabindex="-1"` を付ける）。キーボードと読み上げの位置がページの先頭に飛ばないようにするためである（[アクセシビリティ](./a11y.md)の決まり）。操作の `onClick` がフォーカスをほかへ移したときは、その移した先を残す。

読み上げは、トーストを並べる領域に `role="status"` を付けて行う。読み上げの領域は、中身を足す前からページにないと読み上げられないことがあるため、`ToastProvider` は、トーストがないときも空の領域を出しておく。空の領域は、押す操作を通す（`pointer-events-none`）ので、後ろの画面の操作を妨げない。

トーストは、`popover="manual"` で最前面の層（top layer）に出す。ダイアログを開いている間に出したトーストも、ダイアログと暗幕の後ろに隠れず、手前に見えるようにするためである。`popover="manual"` にするのは、ほかの場所を押したときやほかのメニューを開いたときに、勝手に閉じないようにするためである（消すのは、時間と「閉じる」ボタンだけ）。最前面の層では `z-index` が効かないため、`z-60` のような重なり順のクラスは付けない（[レイアウト](./layout.md)の「地色、重なり、影」）。

最前面の層の中では、後から出したものが手前に重なる。トーストを出した後にダイアログを開いたときも、トーストがダイアログの後ろに隠れないように、部品の側で、出ているトーストを手前に出し直す。

出るときは、不透明度を150msで変える。動きを減らす設定にしている利用者には、動かさずに出す（[インタラクション](./interaction.md)の動き）。

モーダルのダイアログを開いている間に出すトーストは、押さなくてよいもの（自動で消えるもの）だけにする。モーダルのダイアログを開いている間は、ダイアログの外が操作できない（inert）ため、トーストは手前に見えても、操作のボタンや「閉じる」ボタンを押せず、時間も止められない。操作の要る知らせ（「元に戻す」など）は、トーストにせず、ダイアログの中に出す。モーダルのダイアログを開いている間に `action` 付きのトーストを出すと、開発時に `console.warn` で1回だけ知らせる。

```tsx
// NG：ダイアログを開いている間に、操作のあるトーストを出す
toast("添付を外しました。", { action: { label: "元に戻す", onClick: restore } });

// OK：押さなくてよいトーストだけを出す。操作の要る知らせは、ダイアログの中に出す
toast("下書きを保存しました。");
```

### スピナー

ボタンや一部の領域で、処理が進行中であることを示す。処理中のボタンでは、`Button` の `pending` が、文言と一緒にスピナーを出す。

```tsx
// 処理中のボタンは、Button の pending で出す。スピナーを手で入れない
<Button pending pendingLabel="保存中">保存する</Button>
```

### プログレス

ファイルのアップロードや書き出しのような、時間のかかる処理の進み具合を、棒で示す。`Progress` で置く。ネイティブの `<progress>` で作り、済んだ量と全体の量は、読み上げにもそのまま伝わる（`role="progressbar"`）。棒の溝は `bg-muted`、済んだ量は `bg-primary` で描き、角は `rounded-full` にする。

棒には、何の進み具合かを示す名前を付ける。棒の上に `<Label htmlFor>` を置くか、ラベルを置けない場所では `aria-label` を付ける。名前のない棒を描くと、開発時に `console.warn` で1回だけ知らせる。

`value` を省くと、値なしの見た目になる。値なしは、全体の量がまだ分からない間（アップロードの準備中など）だけに使い、量が分かったら同じ棒に値を渡す。値なしの棒は、済んだ量の色を端の消えたぼかしで描き、明滅させる。動きを減らす設定にしている利用者には、明滅させず、ぼかしだけを見せる（[インタラクション](./interaction.md)の動き）。

| props | 値 | 決まり |
| --- | --- | --- |
| `value` | 数値 | 済んだ量。省くと値なしになる。0より小さい値と `max` より大きい値は、端に寄せて描く |
| `max` | 数値 | 全体の量。省いたときは100。件数で進む処理では、件数をそのまま渡す（`value={3} max={12}`） |
| `showValue` | `true`、`false` | 棒の右に、済んだ割合を「40%」のように出す。値なしのときは出さない。棒と同じことを言うので、読み上げからは外す。件数のような別の言い方で示すときは、`showValue` を使わず、ラベルの行に書く |
| `id`、`aria-label`、`aria-labelledby` | `progress` の標準の属性 | 名前を付ける。`<Label htmlFor>` には `id` を渡す |
| `className` | 余白と幅のクラス | 外側の配置だけに使う。棒は、外側の幅いっぱいに伸びる |

```tsx
<div className="space-y-2">
  <Label htmlFor="upload-progress">報告書.pdf をアップロード中</Label>
  <Progress id="upload-progress" value={64} showValue />
</div>

// 全体の量が分かるまでは、値なしで出す
<Progress aria-label="書き出しを準備中" />
```

### 処理中の示し方の使い分け

処理中の示し方は、処理の長さが分かるかと、何を待っているかで決める。

| 処理 | 示し方 |
| --- | --- |
| 全体の量と済んだ量が分かり、数秒より長くかかる（アップロード、書き出し、まとめての取り込み） | `Progress` に値を渡す |
| 上の処理で、全体の量がまだ分からない間（準備中） | `Progress` の値なし。量が分かったら、同じ棒に値を渡す |
| 長さが分からない短い処理（保存、送信、1件の削除） | `Spinner`。ボタンを押した後の処理中なら、`Button` の `pending` |
| 内容の読み込み | `Skeleton`（COMPONENTS-010） |

長さが分からない処理に、値なしの `Progress` を使い続けない。いつ終わるかの手がかりがないまま棒を見せると、止まっているのか進んでいるのかが分からない。終わるまで量の分からない処理は、`Spinner` と、「書き出し中」のような何をしているかの文言で示す。

### スケルトン

内容の読み込み中に、読み込んだ後と同じ配置を保つ。読み込んだ後の一覧と同じ並びで、`bg-muted` の面を並べる。

```tsx
<ul aria-busy="true" className="space-y-2">
  <li className="h-4 w-48 rounded-sm bg-muted" />
  <li className="h-4 w-64 rounded-sm bg-muted" />
  <li className="h-4 w-40 rounded-sm bg-muted" />
</ul>
```

### 空の状態

取得は成功したが、表示する項目が0件のときに使う。状況の文と、次の操作のボタンを組で置く。

```tsx
<div className="space-y-4 text-center">
  <p>まだドキュメントがありません。</p>
  <Button>ドキュメントを作成する</Button>
</div>
```

### エラーの状態

取得に失敗したときに使う。状況の文と、もう一度読み込むボタンを組で置く。

```tsx
<div className="space-y-4 text-center">
  <p>読み込めませんでした。時間をおいてもう一度読み込んでください。</p>
  <Button>もう一度読み込む</Button>
</div>
```

## まとめ方と切り替え

カードは、関連する情報や操作を1つにまとめる面として使う。ふだんの面の境目は、枠線か余白で示す。

タブは、「コメント」「履歴」のように、同じ対象の表示する内容を切り替えるときに使う。開き直したり共有したりしたときに同じ内容を開けるように、選択中のタブはURLで復元できるようにする。タブの名前とパネルの見出しが同じなら、見出しは省く。

アコーディオンは、よくある質問や詳しい設定のように、全体を見渡してから一部だけを読む項目を、縦に並べて畳むときに使う。タブとは、1つだけを見せて切り替えるか、並べたまま開くかで使い分ける。区画を切り替えて1つだけ見せ、選んだものをURLで復元したいならタブにする。項目の名前を並べて全体を見せ、いくつかを同時に開いて見比べたいとき、狭い幅で横に並べられないときはアコーディオンにする。すべての人が読む大事な情報は、畳まずに本文に書く。

同じデータの見せ方の切り替え（表と一覧など）には、セグメントコントロールを使う。中身ごと替わる区画の切り替えには、タブを使う。フォームで送る値を選ぶときは、ラジオボタンを使う。

メニューは、関連する操作が2つ以上あるときに使う。操作が1つなら、直接押せるボタンを置く。削除のような破壊的な操作は、ほかの項目と区切って末尾に置く。

ボタングループは、「縮小する」と「拡大する」のような、同じ対象に対する関係の深い操作を、くっつけて1つのまとまりに見せるときに使う。押すたびに操作を実行するボタンの並びであり、選んだ状態を残さない。選んだ1つを残して見せ方を切り替えるなら、ボタングループではなくセグメントコントロールを使う。関係の薄い操作は、くっつけずに `gap-2` で離して並べる（[余白](./spacing.md)の「並べたボタンの間」）。

区切り線は、余白だけでは区画や項目の境目が分からないときに引く。余白で足りるときは、線を引かない（[余白](./spacing.md)）。
ポップオーバーは、絞り込みの条件や共有の設定のような、操作の一覧ではない補足の内容や小さなフォームを、開いたボタンの近くに出すときに使う。操作を並べるだけならメニューを、後ろの画面を止めて入力させるならダイアログを使う。

### タブ

タブは、`Tabs` の中に、`TabList` と `Tab`、`TabPanel` を組み合わせて置く。選択中のタブは使う側で持ち、URLから読んだ値を `value` に渡し、`onChange` でURLに書く。URLは履歴に積まずに置き換える（`replace`）。タブを切り替えるたびに履歴が増えると、ブラウザの戻るで前のページへ戻れなくなる。

| 部品 | props | 値 | 決まり |
| --- | --- | --- | --- |
| `Tabs` | `value` | 文字列 | 選択中のタブの `value` |
| `Tabs` | `onChange` | `(value: string) => void` | タブを押したとき、矢印キー、Home、Endで移ったときに、選んだタブの `value` で呼ぶ。選択中のタブを押し直したときは呼ばない |
| `TabList` | `aria-label`、`aria-labelledby` | 文字列 | タブの並びの名前。見える見出しがあれば `aria-labelledby` で結ぶ |
| `TabList` | `children` | `Tab` | `Tab` を直下に並べる。別の部品で包まない（入りきらないときに、メニューの項目の名前を `Tab` から読むため） |
| `Tab`、`TabPanel` | `value` | 空白を含まない文字列 | 対応する `Tab` と `TabPanel` に同じ値を渡す |
| `Tab` | `children` | 文字列 | タブの名前。入りきらないときは、そのまま「その他」のメニューの項目の名前になる |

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

タブが横幅に入りきらないときは、`TabList` が入りきらないタブを、並びの末尾の「その他」のメニュー（`Menu`）にまとめる。使う側で幅を測ったり、タブを数で切ったりしない。並びの幅は `TabList` の置き場所の幅で決まるので、横に並ぶ要素の中に置くときは、`TabList` に `min-w-0 flex-1` のような縮められる幅を渡す。

- 先頭から順に入るだけ並べ、残りをメニューにまとめる。並びの順は変えない
- 選択中のタブは、メニューにまとめない。入りきらない位置にあるときは、見えている末尾のタブと入れ替えて、並びの末尾に出す。選択中のタブはTabキーで止まる唯一のタブで、パネルの名前（`aria-labelledby`）の元でもあり、どれを見ているかが並びから分かるようにするためである
- メニューの項目が1つだけになるときは、もう1つタブをまとめる。操作が1つのメニューは作らない（[メニュー](#メニュー)）
- 矢印キーとHome、Endは、並びに見えているタブだけで回る。まとめたタブへは、「その他」のボタンから移る
- メニューの項目を選ぶと、そのタブの `value` で `onChange` を呼び、選んだタブを並びに出して、フォーカスをそのタブへ移す

### セグメントコントロール

同じデータの見せ方の切り替え（表と一覧など）は、`SegmentedControl` の中に `Segment` を2〜5個並べて置く。グループは `role="radiogroup"`、選択肢はネイティブの `<input type="radio">` で作り、矢印キーで隣へ移って選ぶ操作と、Tabキーで止まるのを選択中の選択肢だけにすることは、ブラウザに任せる。選択中の選択肢は使う側で持ち、`value` に渡して `onChange` で書き換える。

選択は、面（`primary`）と文字の色で示し、文字の太さと余白は変えない（[interaction.md](./interaction.md) の INTERACTION-015）。全体の高さは44pxで、選択肢の押せる範囲も44pxにする。

| 部品 | props | 値 | 決まり |
| --- | --- | --- | --- |
| `SegmentedControl` | `value` | 文字列 | 選択中の `Segment` の `value` |
| `SegmentedControl` | `onChange` | `(value: string) => void` | 選択肢を押したとき、矢印キーで移ったときに、選んだ `Segment` の `value` で呼ぶ |
| `SegmentedControl` | `aria-label`、`aria-labelledby` | 文字列 | 選択肢の並びの名前（「表示の形式」）。見える見出しがあれば `aria-labelledby` で結ぶ。どちらもないときは、開発時に `console.warn` で1回だけ知らせる |
| `SegmentedControl` | `disabled` | `true`、`false` | すべての選択肢を押せなくする |
| `Segment` | `value` | 文字列 | 選択肢を見分ける値。グループの中で重ならない値にする |
| `Segment` | `children` | 文字列 | 選択肢の文言。1語か2語の短い名前にし、折り返さない |
| `Segment` | `icon` | アイコンの要素 | 文言の前に置くアイコン。大きさ（`size-4`）と `aria-hidden="true"` だけを付け、色は部品が選択の状態に合わせて付ける |
| `Segment` | `aria-label` | 文字列 | `children` を省いたアイコンだけの選択肢の名前。必ず付ける。ないときは、開発時に `console.warn` で1回だけ知らせる |
| `Segment` | `disabled` | `true`、`false` | その選択肢だけを押せなくする。押せない理由を近くに書く |
| `SegmentedControl` | `className` | 余白のクラス | 外側の配置だけに使う |

```tsx
const view = searchParams.get("view") ?? "table";

<SegmentedControl aria-label="表示の形式" value={view} onChange={value => setSearchParams({ view: value }, { replace: true })}>
  <Segment value="table" icon={<TableIcon aria-hidden="true" className="size-4" />}>表</Segment>
  <Segment value="list" icon={<ListIcon aria-hidden="true" className="size-4" />}>一覧</Segment>
</SegmentedControl>

// アイコンだけの選択肢には、aria-label で名前を付ける
<SegmentedControl aria-label="表示の形式" value={view} onChange={setView}>
  <Segment value="table" aria-label="表" icon={<TableIcon aria-hidden="true" className="size-4" />} />
  <Segment value="list" aria-label="一覧" icon={<ListIcon aria-hidden="true" className="size-4" />} />
</SegmentedControl>
```

### アコーディオン

アコーディオンは、`Accordion` の中に `AccordionItem` を並べて置く。ネイティブの `<details>` と `<summary>` で描き、開閉、キーボードの操作（Enter、Space）、開閉の状態の読み上げは、ブラウザーに任せる。開閉の行は、高さ44px以上を押せる範囲にし、右端の下向きの矢印（`ChevronDownIcon`）を、開いているときに上向きにする。矢印を回す動きは150msで、動きを減らす設定では止める。中身を開く動きは付けない。高さを動かすことになり、[interaction.md](./interaction.md) の「動き」で、動かすのは不透明度と位置だけと決めているためである。

同時に1つだけ開くときは、`exclusive` を付ける。`<details>` の `name` 属性で作り、1つを開くとブラウザーがほかを閉じる。`name` はページの中で共有されるので、`Accordion` がグループごとに重ならない値を作る。`name` 属性はBaseline 2024で、Chrome・Edge 120、Firefox 130、Safari 17.2から使える（[MDN](https://developer.mozilla.org/en-US/docs/Web/API/HTMLDetailsElement/name)、[Chrome for Developers](https://developer.chrome.com/docs/css-ui/exclusive-accordion)）。対応しないブラウザーでは、同時にいくつでも開ける形になるだけで、開閉はできる。

開閉の行（`summary`）には、見出しの要素を入れない。`summary` はボタンとして読み上げられ、中の見出しは、読み上げの見出しの一覧に出ないことがある（[Scott O'Hara「details summary」](https://www.scottohara.me/blog/2022/09/12/details-summary.html)）。見出しは、アコーディオンの前に置く。項目ごとに見出しの一覧から移りたい内容なら、畳まずに見出しと本文で並べる。

| 部品 | props | 値 | 決まり |
| --- | --- | --- | --- |
| `Accordion` | `exclusive` | `true`、`false` | 省いたときは `false` で、いくつでも同時に開ける。`true` にすると、同時に1つだけ開く |
| `AccordionItem` | `label` | 文字列 | 開閉の行に出す名前。文字列だけを受け取り、見出しの要素は入れない |
| `AccordionItem` | `defaultOpen` | `true`、`false` | 最初に開いておく。開いた後の開閉は、ブラウザーが持つ |
| `AccordionItem` | `onToggle` など | `details` の標準の属性 | そのまま受け取る。`name`、`open`、`title` は受け取らない |
| どちらも | `className` | 余白と幅のクラス | 外側の配置だけに使う |

```tsx
<section>
  <h2 className="mb-4 text-xl font-semibold">よくある質問</h2>
  <Accordion exclusive>
    <AccordionItem label="ゴミ箱に移したドキュメントは、いつ消えますか" defaultOpen>
      <p>ゴミ箱に移してから30日後に、完全に削除されます。</p>
    </AccordionItem>
    <AccordionItem label="共有したリンクを止めるには">
      <p>共有の設定で「リンクを知っている人」をオフにします。</p>
    </AccordionItem>
  </Accordion>
</section>
```

### メニュー

メニューは `Menu` で置き、項目を `MenuItem` で2つ以上並べる。開くボタンは `Menu` が `Button` で作る。破壊的な項目は、`MenuSeparator` の後ろの末尾に、`variant="danger"` で置く。

| props | 値 | 決まり |
| --- | --- | --- |
| `label`（`Menu`） | 文字列 | 開くボタンの名前。`icon` を渡したときは、ボタンの `aria-label` になる |
| `icon`（`Menu`） | アイコン | 渡すと、アイコンだけのボタン（`ghost`、`size="icon"`）で開く。行の操作のメニューに使う。省いたときは、`label` の文字の `secondary` のボタンで開く |
| `variant`（`MenuItem`） | `ghost`、`danger` | 省いたときは `ghost`。`danger` は `danger-text` の文字で描き、末尾に置く |
| `disabled`（`MenuItem`） | `true` | 押せなくする。`disabled` の属性ではなく `aria-disabled` にし、矢印キーでは止まるが、押しても実行せず、メニューも閉じない。項目の名前だけを薄くする |
| `description`（`MenuItem`） | 文字列 | 項目の名前の下に出す補足。押せない項目には、押せない理由と権限の得方を書く。`aria-describedby` で項目に結ぶ |
| `className` | 余白と幅のクラス | 外側の配置だけに使う。`Menu` では開くボタンに付く |

`MenuItem` は `button` の標準の属性（`onClick` など）を、そのまま受け取る。項目を選ぶと、メニューを閉じて開いたボタンへフォーカスを戻してから、`onClick` を実行する。項目が1つ以下のメニューを開くと、開発時に `console.warn` で1回だけ知らせる。

```tsx
<Menu label="その他の操作" icon={<EllipsisIcon aria-hidden="true" className="size-4" />}>
  <MenuItem onClick={rename}>名前を変更する</MenuItem>
  <MenuItem onClick={duplicate}>複製する</MenuItem>
  <MenuSeparator />
  <MenuItem variant="danger" onClick={confirmDelete}>ゴミ箱に移動する</MenuItem>
</Menu>
```

権限がなくて押せない項目は、権限を得られる見込みがあるなら、隠さずに `disabled` にし、`description` に押せない理由と権限の得方を書く（[interaction.md](./interaction.md) の「権限」）。押せない項目にも矢印キーで止まり、読み上げでは、押せないことと理由が伝わる（WAI-ARIAのメニューの書き方と同じ）。

```tsx
<MenuItem disabled description="編集者だけが移動できます。管理者に編集者の権限を頼んでください。">
  フォルダに移動する
</MenuItem>
```

`MenuSeparator` は、`Separator` を `decorative={false}` で描く。メニューの中の区切りは、項目のまとまりの区切りとして読み上げにも伝える。

### ボタングループ

ボタングループは `ButtonGroup` で置き、中に `Button` を2つ以上並べる。補助的な操作が多いときは、末尾に `Menu` を `label="その他"` の文字のボタンで置き、残りの操作をまとめる。`ButtonGroup` は `role="group"` の `div` で描き、名前（`aria-label` か `aria-labelledby`）でまとまりを読み上げに伝える。

| props | 値 | 決まり |
| --- | --- | --- |
| `aria-label`、`aria-labelledby` | 文字列 | まとまりの名前。見える見出しがあれば `aria-labelledby` で結ぶ。どちらもないと、開発時に `console.warn` で1回だけ知らせる |
| `orientation` | `horizontal`、`vertical` | 省いたときは `horizontal`。`vertical` は縦に並べ、ボタンの幅を一番広いボタンにそろえる |
| `className` | 余白と幅のクラス | 外側の配置だけに使う。中のボタンの角の丸みや線は、`ButtonGroup` が決める |

くっつけたときの角の丸みと境目の線は、`ButtonGroup` が中のボタンに当てる（[余白](./spacing.md)の「くっつけて並べる部品」）。外側の角だけを `rounded-md` で丸め、境目には `border` の色の線を1本だけ引く。フォーカスの輪は、隣のボタンに隠れないように、ボタンの内側に描く。

中のボタンは、次のようにそろえる。

- `variant` は省いて `secondary` にする。`ghost` は面がなく、まとまりに見えない。`primary` は、まとまりの中の1つだけを強く見せてしまう
- `size` は、すべて同じ値にする。縦に並べるときは `sm` を使わない。`sm` は見た目の外に押せる範囲を上下に広げるため、縦に並べると隣のボタンの押せる範囲と重なる
- 末尾の `Menu` には `icon` を渡さない。`icon` を渡すと `ghost` のボタンになり、ほかのボタンと面がそろわない

中のボタンは、どれもTabキーで止まる。矢印キーで移る形（`role="toolbar"`）にはしない。

```tsx
<ButtonGroup aria-label="ドキュメントの操作">
  <Button onClick={share}>共有する</Button>
  <Button onClick={duplicate}>複製する</Button>
  <Menu label="その他">
    <MenuItem onClick={rename}>名前を変更する</MenuItem>
    <MenuItem onClick={move}>フォルダに移動する</MenuItem>
    <MenuSeparator />
    <MenuItem variant="danger" onClick={confirmDelete}>ゴミ箱に移動する</MenuItem>
  </Menu>
</ButtonGroup>

<ButtonGroup aria-label="表示の倍率">
  <Button size="icon" aria-label="縮小する"><ZoomOutIcon aria-hidden="true" className="size-4" /></Button>
  <Button size="icon" aria-label="拡大する"><ZoomInIcon aria-hidden="true" className="size-4" /></Button>
</ButtonGroup>
```

### 区切り線

区切り線は `Separator` で引く。`border-t` や `border-l` を画面ごとに書かない。ネイティブの `hr` で描き、色は `border` のトークン、太さは1pxにする。

既定は飾りの線にし、読み上げから外す（`aria-hidden="true"`）。見出しのない2つのまとまりの境目のように、区切りがあることを読み上げでも伝えたいときだけ、`decorative={false}` にして `role="separator"`（`hr` の暗黙の役割）として伝える。見出しやリストで区切りが伝わっているときは、飾りのままにする。

| props | 値 | 決まり |
| --- | --- | --- |
| `orientation` | `horizontal`、`vertical` | 省いたときは `horizontal`。`vertical` は、横に並べた項目（`flex` の行）の間に置き、行の高さに伸ばす |
| `decorative` | `true`、`false` | 省いたときは `true` で、読み上げから外す。`false` にすると `role="separator"` として伝え、`vertical` のときは `aria-orientation="vertical"` を付ける |
| `className` | 余白のクラス | `my-4`、`mx-2` のような外側の配置だけに使う。色や太さは上書きしない |

```tsx
<section>…</section>
<Separator className="my-6" />
<section>…</section>

<div className="flex items-center gap-4 text-sm text-muted-foreground">
  <span>更新日 2026年11月30日</span>
  <Separator orientation="vertical" />
  <span>作成者 山田</span>
</div>
```

### ポップオーバー

ポップオーバーは `Popover` で置き、中身を `children` で渡す。開くボタンは `Popover` が `Button` で作る。開いたら中の最初の入力欄へフォーカスを移し、閉じたら開いたボタンへ戻す。

| props | 値 | 決まり |
| --- | --- | --- |
| `label` | 文字列 | 開くボタンの名前。ポップオーバーの名前（`aria-labelledby`）にもなる |
| `children` | 補足の文や、小さなフォーム | 中身。入力欄があれば、開いたときに最初の入力欄へフォーカスを移す |
| `className` | 余白と幅のクラス | 外側の配置だけに使う。開くボタンに付く |

```tsx
<Popover label="絞り込む">
  <form className="space-y-4" onSubmit={applyFilter}>
    <Field id="owner" label="作成者"><Input /></Field>
    <div className="flex justify-end">
      <Button type="submit" variant="primary">適用する</Button>
    </div>
  </form>
</Popover>
```

## ダイアログ

入力や編集には、フォームを持つダイアログを使う。確認のダイアログは、実行する前の確認に使う。確認のダイアログを開いた直後のフォーカスは、キャンセルのボタンに置く。

確認のダイアログは、作業を止めて応答を求めるので、役割を `alertdialog` にする。実行のボタンを押したら、処理が終わるまでダイアログを開いたままにし、実行のボタンを処理中（スピナーと「削除中」のような文言）にする。処理中は、キャンセル、Escキーでも閉じない。失敗したら、閉じずにダイアログの中に理由をバナー（`danger`）で出し、もう一度実行できるようにする。

実行のボタンの色は、取り消せない操作では `danger`、ゴミ箱への移動のようにあとから取り消せる操作では `primary` にする。色の選び忘れで、取り消せない操作が `primary` で出ないように、`ConfirmDialog` は色の既定の値を持たず、`confirmVariant` を必ず渡す形にする。取り消せる操作に確認のダイアログを出すのは、まとめて行う影響の大きい操作と、ほかの人に影響する操作だけにする（[interaction.md](./interaction.md) の「軽い操作に確認のダイアログを出さない」）。

入力や編集のダイアログには、右上に閉じるボタン（×）を置く。確認のダイアログには置かない。確認のダイアログでは、閉じる操作をキャンセルの1つにまとめ、閉じたのか取り消したのかを迷わせないためである。

### ダイアログの部品

入力や編集のダイアログは `Dialog` で、確認のダイアログは `ConfirmDialog` で置く。どちらも開閉の状態は使う側で持ち、`open` で開き、`onClose` で `open` を `false` にする。閉じた後は、部品が開いた要素へフォーカスを戻す。

`Dialog` は、右上の閉じるボタン（`CloseButton`）を内蔵する。使う側で閉じるボタンを置かない。閉じるボタンは、見た目では見出しの右に出るが、DOMでは中身の後ろに置く。開いた直後のフォーカスは、閉じるボタンではなく、中身の最初の入力欄やボタンに移る。

フォームを送信している間は、`Dialog` の `pending` を `true` にする。送信中は、Escキー、暗幕、閉じるボタン（×）のどれでも閉じない。閉じるボタンは押せなくするが、`disabled` ではなく `aria-disabled` にし、フォーカスを外さない（`Button` の `pending` と同じ作り）。送信のボタンは `Button` の `pending` で処理中にし、中身のキャンセルのボタンは、確認のダイアログと同じく押せなくする（キャンセルは中身に置くので、使う側で `disabled` を渡す）。

| props | 値 | 決まり |
| --- | --- | --- |
| `open` | `true`、`false` | 開いているか |
| `onClose` | 関数 | Escキー、暗幕と右上の閉じるボタン（`Dialog` だけ）、中のボタンで閉じたとき、`ConfirmDialog` の実行が終わったときに呼ばれる。`open` を `false` にする |
| `title` | 文字列 | 見出し。ダイアログの名前（`aria-labelledby`）になる |
| `children`（`Dialog`） | フォームとボタンなど | 中身 |
| `pending`（`Dialog`） | `true`、`false` | 送信している間 `true` にする。Escキー、暗幕、閉じるボタン（×）のどれでも閉じない。閉じるボタンは `aria-disabled` にして押しても何もせず、フォーカスは外さない。省いたときは `false` |
| `description`（`ConfirmDialog`） | 文字列 | 操作の結果。元に戻せないなら、そのことを書く |
| `confirmLabel`（`ConfirmDialog`） | 文字列 | 実行のボタンの文言（[writing.md](./writing.md) の「ボタンと確認」） |
| `onConfirm`（`ConfirmDialog`） | 関数 | 実行のボタンを押したときに呼ばれる。何も返さなければ、すぐに `onClose` を呼ぶ。Promiseを返すと、終わるまで開いたまま実行のボタンを処理中にし、解決したら `onClose` を呼ぶ。rejectしたら閉じずに、`Error` の `message` をダイアログの中に出す。`message` には、理由と次に取れる行動を書く（[writing.md](./writing.md) の「エラーと空の状態」）。`message` がないときは「実行できませんでした。時間をおいてもう一度お試しください。」を出す |
| `pendingLabel`（`ConfirmDialog`） | 文字列 | 処理中の実行のボタンの文言（例：`削除中`）。省いたときは `処理中`。ボタンの幅は、長いほうの文言に合わせて変えない |
| `confirmVariant`（`ConfirmDialog`） | `danger`、`primary` | 実行のボタンの色。必須で、既定の値はない。取り消せない操作は `danger`、あとから取り消せる操作は `primary` にする |

```tsx
// 送信している間は pending で閉じなくし、送信のボタンを処理中にする
<Dialog open={open} onClose={() => setOpen(false)} title="名前を変更する" pending={saving}>
  <form className="space-y-6" onSubmit={save}>
    <Field id="title" label="タイトル" required><Input /></Field>
    <div className="flex justify-end gap-2">
      <Button onClick={() => setOpen(false)} disabled={saving}>キャンセル</Button>
      <Button type="submit" variant="primary" pending={saving} pendingLabel="保存中">保存する</Button>
    </div>
  </form>
</Dialog>

<ConfirmDialog
  open={confirmOpen}
  onClose={() => setConfirmOpen(false)}
  title="このドキュメントを完全に削除しますか？"
  description="完全に削除すると元に戻せません。"
  confirmLabel="完全に削除する"
  pendingLabel="削除中"
  confirmVariant="danger"
  // Promiseを返すと、終わるまで開いたまま処理中にする。rejectした Error の message を中に出す
  onConfirm={() => deletePermanently(id)}
/>

<ConfirmDialog
  open={trashOpen}
  onClose={() => setTrashOpen(false)}
  title="3件のドキュメントをゴミ箱に移動しますか？"
  description="ゴミ箱のドキュメントは、30日後に完全に削除されます。それまではゴミ箱から元に戻せます。"
  confirmLabel="ゴミ箱に移動する"
  pendingLabel="移動中"
  confirmVariant="primary"
  onConfirm={() => moveToTrash(ids)}
/>
```

### ドロワー

ドロワーは、画面の端から出すパネルである。今の画面を見せたまま、768px未満のナビゲーションや、一覧の項目の詳細のような補助の中身を出すときに使う。入力や編集のフォームと、実行する前の確認には、ドロワーではなくダイアログを使う。

ドロワーは `Drawer` で置く。ダイアログと同じく、ネイティブの `<dialog>` を `showModal()` で最前面の層に出し、開閉とフォーカスの管理を `Dialog` と共有する（[ダイアログの作り方](#ダイアログの作り方)）。暗幕を押すと閉じ、Escキーでも閉じる。閉じた後は、開いた要素へフォーカスを戻す。開いている間は、後ろのページのスクロールを止める。見出しの横に、閉じるボタン（`CloseButton`）を置く。

高さは画面いっぱい（`h-dvh`）にし、幅は320px（`w-80`）にする。幅の上限はブラウザの既定（画面の幅から余白を引いた値）に任せ、狭い画面でも暗幕を押せる所を残す。中身が多いときは、見出しと閉じるボタンを残して、中身だけをスクロールする。

出るときは、外から端へ200msで位置だけを動かす。動きを減らす設定にしている利用者には、動かさずに出す（[インタラクション](./interaction.md)の動き）。閉じるときは動かさない。

| props | 値 | 決まり |
| --- | --- | --- |
| `open` | `true`、`false` | 開いているか |
| `onClose` | 関数 | Escキー、暗幕、閉じるボタン、中のボタンで閉じたときに呼ばれる。`open` を `false` にする |
| `title` | 文字列 | 見出し。ドロワーの名前（`aria-labelledby`）になる |
| `side` | `right`、`left` | 出す端。省いたときは `right`。768px未満のナビゲーションは `left` にする |
| `children` | ナビゲーションや詳細など | 中身 |

768px未満では、メニューをボタンで開く形にしてよい（[ナビゲーション](./navigation.md)の「ヘッダーと画面の移動」）。その形をドロワーで作るときは、左から出す。開くボタンは768px未満だけに出し、768px以上ではメニューを常に表示する。項目を選んだら、ドロワーを閉じる。

```tsx
<nav aria-label="メニュー" className="hidden md:block">{items}</nav>
<div className="md:hidden">
  <Button variant="ghost" size="icon" aria-label="メニューを開く" onClick={() => setMenuOpen(true)}>
    <MenuIcon aria-hidden="true" className="size-4" />
  </Button>
</div>
<Drawer open={menuOpen} onClose={() => setMenuOpen(false)} title="メニュー" side="left">
  {/* 項目を選んだら閉じる。画面を移っても開いたままにしない */}
  <nav aria-label="メニュー" onClick={event => (event.target as Element).closest("a") && setMenuOpen(false)}>
    {items}
  </nav>
</Drawer>

<Drawer open={detailsOpen} onClose={() => setDetailsOpen(false)} title="ドキュメントの詳細">
  <dl>…</dl>
</Drawer>
```

## 表示

この見出しには、アバターのように、操作を持たず、人やものを示すだけの部品をまとめる。

### アバター

アバターは、ヘッダーのユーザーメニューやコメントの投稿者のように、人を小さな丸い画像で示すときに使う。角の丸みは `rounded-full`（[spacing.md](./spacing.md) の「角の丸み」）にする。

画像がないときと、画像を読み込めないときは、`muted` の面に名前の頭文字を出す。頭文字の面を、状態の色や人ごとの色で塗り分けない。色で人を区別すると、色の見分けにくい人に伝わらず、状態の色の意味とも混ざる。

アバターは `Avatar` で置く。名前を必ず渡し、画像があれば `src` に渡す。

| props | 値 | 決まり |
| --- | --- | --- |
| `name` | 文字列 | 人の名前。画像の代替テキストと、頭文字の元になる |
| `src` | 画像のURL | 省いたときと読み込めないときは、名前の頭文字を出す。`src` が変わったら、もう一度画像を読み込む |
| `size` | `sm`、`md`、`lg` | 大きさは、`sm` が24px、`md` が32px、`lg` が40px。省いたときは `md` |
| `decorative` | `true`、`false` | 隣に名前の文字があるときは `true` にする。画像を `alt=""` にし、頭文字も読み上げから外す。省いたときは `false` で、アバターを名前で読み上げる |
| `className` | 余白のクラス | 外側の配置だけに使う。大きさ、色、角の丸みは上書きしない |

頭文字は、名前から次のように取る。

| 名前 | 取り方 | 例 |
| --- | --- | --- |
| 漢字、ひらがな、カタカナで始まる名前 | 先頭の1文字（姓の1文字目） | 「近藤 優太」は「近」 |
| それ以外の名前 | 空白で分けた最初の語と最後の語の1文字目を、大文字で2文字まで | 「Yuta Kondo」は「YK」、「Plain」は「P」 |
| 空の名前、空白だけの名前 | 頭文字の代わりに人のアイコン | 「 」は人のアイコン |

日本語の名前を1文字にするのは、漢字を2文字並べると、24pxの丸に収まらないためである。

頭文字の文字の大きさは、`sm` が `text-xs`（12px）、`md` が `text-sm`、`lg` が `text-base` にする。`sm` の12pxは、[typography.md](./typography.md) の「本文と操作要素に `text-xs` を使わない」の例外である。

```tsx
// アバターだけで人を示す。名前で読み上げる
<Avatar name="近藤 優太" src={user.avatarUrl} />

// 隣に名前があるときは、名前を二度読み上げないように、アバターを読み上げから外す
<div className="flex items-center gap-2">
  <Avatar name="近藤 優太" src={user.avatarUrl} size="sm" decorative />
  <span className="text-sm">近藤 優太</span>
</div>
```

## グラフ

グラフは、数値の推移や比較を見せるときに使う。描き方、色、軸、凡例、読み上げ、ツールチップの決まりは [chart.md](./chart.md) に書く。どのグラフも、名前と要点の説明を図の上に出し、「表で見る」で値の表に切り替えられる。

量を項目ごとに比べるときは棒グラフ（`BarChart`）、時間に沿った推移を見せるときは折れ線グラフ（`LineChart`）を使う。

### グラフの部品

`BarChart` と `LineChart` は、同じ props を受け取る。

| props | 値 | 決まり |
| --- | --- | --- |
| `label` | 文字列 | グラフの名前。図の上に出し、図と値の表の名前にする |
| `description` | 文字列 | グラフが伝える要点を1〜2文で書く。図の種類の説明にしない（[chart.md](./chart.md) の CHART-004） |
| `labels` | 文字列の配列 | 項目の軸に並べる項目の名前（「4月」など） |
| `series` | `{ name, values }` の配列 | 系列。5つまで。`values` は `labels` と同じ順・同じ数で並べ、値のない項目は `null` にする |
| `unit` | 文字列 | 値の単位（「件」「%」「MB」）。値の書き方は部品が [writing.md](./writing.md) に合わせて決める |
| `valueLabel` | 文字列 | 値の軸の名前。単位があれば「問い合わせの数（件）」の形で、図の左上に出す |
| `categoryLabel` | 文字列 | 項目の軸の名前。値の表の1列目の見出しにする。省いたときは「項目」 |
| `emptyMessage` | 文字列 | 値が1つもないときの文。データがまだないときと、絞り込みの結果が0件のときで書き分ける。省いたときは「まだデータがありません。」 |
| `height` | 数値（px） | 図の高さ。省いたときは240。幅は置いた場所に合わせる |
| `className` | 余白と幅のクラス | 外側の配置だけに使う |

```tsx
<BarChart
  label="窓口ごとの問い合わせ"
  description="どの月もメールがいちばん多く、チャットは6月から増えています。"
  labels={["4月", "5月", "6月"]}
  series={[
    { name: "メール", values: [80, 112, 140] },
    { name: "チャット", values: [10, 30, 51] },
  ]}
  unit="件"
  valueLabel="問い合わせの数"
  categoryLabel="月"
/>

<LineChart
  label="月ごとの容量"
  description="画像の容量が増え続けていて、9月に文書の容量を超えました。"
  labels={months}
  series={[
    { name: "文書", values: documents },
    { name: "画像", values: images },
  ]}
  unit="GB"
  valueLabel="使っている容量"
  categoryLabel="月"
/>
```

## フォーカスを動かす部品の作り方

ダイアログ、タブ、メニュー、ポップオーバー、日付カレンダーは、フォーカスの移動、閉じた後のフォーカスの戻し方、キーボードの操作を部品の側で受け持つ。使う側が画面ごとにフォーカスを管理しなくても、[アクセシビリティ](./a11y.md)の決まりを守れるようにする。

どの部品も、RadixやBase UIのようなヘッドレスのライブラリを使わずに作る。ブラウザが持つ機能（`<dialog>`、Popover API）に任せられることは任せ、足りない分だけを自作する。原則の「Plain to build」に沿って標準のWeb技術だけで作り、配る部品の依存を増やさないためである。

### ダイアログの作り方

ネイティブの `<dialog>` を、`showModal()` で開く。ドロワー（`Drawer`）も同じ作り方にし、下の「自作する」の仕組み（確認のダイアログだけのものを除く）を、ダイアログと共有する。

| 分け方 | 内容 |
| --- | --- |
| ネイティブに任せる | 手前の層（top layer）への表示、暗幕（`::backdrop`）、ダイアログの外を操作できなくすること、Escキーで閉じること、開いた直後のフォーカス（中の最初のフォーカスできる要素へ移す） |
| 自作する | 開閉の状態と `open` のpropsの同期（`close` イベントで閉じたことを受け取る）、閉じた後に開いたボタンへフォーカスを戻すこと。暗幕を押したときに閉じること（確認のダイアログでは閉じない）。開いている間、後ろのページのスクロールを止めること。確認のダイアログで、開いた直後のフォーカスをキャンセルのボタンへ移すこと（Reactは閉じた `<dialog>` の中に `autofocus` を書き出さないため、`autoFocus` では移らない）。確認のダイアログの `role="alertdialog"`。確認のダイアログの処理中とフォームのダイアログの送信中に、Escキー、暗幕、閉じるボタン（×）で閉じないこと（Escキーは `cancel` イベントを取り消し、続けて押されて閉じたときは開き直す。×は `aria-disabled` にしてフォーカスを保つ）。入力や編集のダイアログの右上の閉じるボタン（`CloseButton`）。DOMでは中身の後ろに置き、開いた直後のフォーカスがネイティブの動きのまま中身の最初の要素に移るようにする |
| 作らない | `div` に `role="dialog"` を付けたダイアログ、フォーカスを中に閉じ込める自作の仕組み、重なり順の `z-40` |

暗幕は、`backdrop:bg-overlay/50` のように `::backdrop` に `overlay` のトークンで塗る。手前の層に出て `z-index` が効かないため、`z-` のクラスは付けない（[レイアウト](./layout.md)の「地色、重なり、影」）。

閉じ方は、ダイアログの種類で分ける。

| ダイアログ | Escキー | 取り消しのボタン | 閉じるボタン（×） | 暗幕を押す |
| --- | --- | --- | --- | --- |
| 確認のダイアログ | 閉じる | 閉じる | 置かない | 閉じない |
| 確認のダイアログ（実行の処理中） | 閉じない | 閉じない（押せない） | 置かない | 閉じない |
| それ以外のダイアログ（入力や編集のフォームなど） | 閉じる | 閉じる | 閉じる | 閉じる |
| それ以外のダイアログ（送信中） | 閉じない | 閉じない（押せない） | 閉じない（押せない） | 閉じない |
| ドロワー | 閉じる | 置かない | 閉じる | 閉じる |

Escキーで閉じるのは、WAI-ARIA Authoring Practices（APG）のDialog (Modal) Patternのキーボード操作に沿う。確認のダイアログで暗幕を押しても閉じないのは、APGのAlert Dialog Patternが、確認のダイアログを、作業を止めて応答を求めるものとしているためである。暗幕を押しただけで閉じると、実行するのかしないのかを選ばないまま、確認が消える。それ以外のダイアログは、APGが、ダイアログの外を操作しようとしたときに閉じる作り方も挙げているため、暗幕を押すと閉じる。

処理中と送信中に閉じないのは、閉じると、実行が済んだのか失敗したのかを伝える場所がなくなるためである。キャンセルも押せなくする。部品には始まった処理を止める手段がなく、押せても実行は止まらないためである。

開いている間は、後ろのページのスクロールを止める。APGは、モーダルのダイアログの後ろを操作できない（inert）ものとしているが、`showModal()` で開いても、ホイールやタッチでの後ろのページのスクロールは止まらない。後ろが動くと、閉じた後に、開く前に見ていた位置を見失う。

### タブの作り方

自作し、WAI-ARIAのTabsのパターン（`role="tablist"`、`role="tab"`、`role="tabpanel"`）に合わせる。タブに相当するネイティブの要素はない。

| 分け方 | 内容 |
| --- | --- |
| ネイティブに任せる | なし。選択中のタブをURLで復元するのは、使う側のルーターで行う |
| 自作する | 矢印キーでのタブの移動（左右の矢印キーで隣へ、端では反対の端へ回る。Home、Endで最初と最後へ）。移ったタブをすぐに選び、そのパネルを出すこと（自動の選択）。roving tabindexで、Tabキーで止まるのは選択中のタブだけにし、ほかのタブは `tabIndex={-1}` にする。`aria-selected`、`aria-controls`、`aria-labelledby` の付け方。タブの並びの幅を `ResizeObserver` で測り、入りきらないタブを「その他」のメニューにまとめること |
| 作らない | 縦に並ぶタブ、タブの中のタブ、移っただけでは選ばず、SpaceキーかEnterキーで選ぶ操作（手動の選択） |

矢印キーで移ったタブは、すぐに選ぶ。APGのTabs Patternが、パネルを目立った遅れなく出せるなら、フォーカスを受けたタブを自動で選ぶことを推奨しているためである。HomeキーとEndキーで最初と最後のタブへ移るのも、APGのキーボード操作に沿う（APGでは省いてよい操作だが、タブが多いときに端まで矢印キーを押し続けずに済むため、作る）。

自動の選択では、矢印キーを押すたびにパネルが切り替わる。パネルの中身の読み込みに時間がかかると、タブを移るたびに待たされるため、パネルは遅れなく出せるようにする。

入りきらないタブをまとめる「その他」のボタンは、`tablist` の外（すぐ後ろ）に置く。WAI-ARIAでは `tablist` の子は `tab` だけで、メニューを開くボタンを `tab` に混ぜると、タブの数と位置の読み上げがずれるためである。まとめたタブは、要素を残したまま `hidden` にし、パネルの `aria-labelledby` と、タブの `aria-controls` の先を消さない。メニューの項目は `menuitem` にし、選択中の印（`menuitemradio`）は付けない。選択中のタブはメニューに入らないためである。

タブの幅は、すべてのタブの名前を写した見えない層で測る。まとめたタブは `hidden` で幅が0になり、その場では測れないためである。描いた直後、画面に出す前に測るので、入りきらないタブが一瞬はみ出して見えることはない。

### メニューの作り方

Popover API（`popover` 属性）で開閉し、キーボードの操作を自作する。

| 分け方 | 内容 |
| --- | --- |
| ネイティブに任せる | 手前の層への表示、メニューの外を押したときに閉じること（light dismiss）、ほかのメニューを開いたときに前のメニューを閉じること |
| 自作する | `role="menu"`、`role="menuitem"` と、開くボタンの `aria-haspopup="menu"`、`aria-expanded`。開いたら最初の項目にフォーカスを移すこと。上下の矢印キーで項目を移動し（端では反対の端へ回る）、Home、Endで最初と最後へ移ること。Escキーで閉じること。Tabキー（Shift+Tabキー）でメニューの外へ出たときに閉じること。項目を選んだときと、Escキーで閉じたときに、開いたボタンへフォーカスを戻すこと |
| 作らない | サブメニュー（項目の中のメニュー）、項目の頭文字のキーで項目へ移る操作（type-ahead） |

Tabキーでメニューの外へ出たときは、メニューを閉じ、フォーカスはTabキーのふつうの移動先へ進める。開いたボタンへは戻さない。APGのMenu and Menubar Patternが、Tabキーでメニューの外へフォーカスを移し、メニューを閉じるとしているためである。Tabキーはメニューの項目の間を移らない。項目の間は矢印キーで移る。

頭文字のキーで項目へ移る操作は作らない。APGでは省いてよい操作であり、操作が2つ以上で多すぎないメニューなら、矢印キーとHome、Endで足りる。

サブメニューを作らないのは、[ナビゲーション](./navigation.md)と同じく、操作を深い階層に隠さないためである。操作が多いときは、メニューを分けるか、画面に直接置く。

メニューは、CSSのanchor positioningで、開いたボタンの真下に、ボタンの左端に合わせて置く（`position-area: block-end span-inline-end`）。下に入りきらないときは、ボタンの上に出す（`position-try-fallbacks: flip-block`）。anchor positioningに対応していないブラウザでは、開いたときに、ボタンの位置からメニューの位置を計算して真下に置く。どちらの場合も、重なり順の `z-50` は付けない。

### ポップオーバーの作り方

メニューと同じく、Popover API（`popover="auto"` と `popovertarget`）で開閉し、フォーカスの移し方と戻し方を自作する。中身は操作の一覧ではないため、`role="dialog"` を付け、矢印キーでの移動は作らない。

| 分け方 | 内容 |
| --- | --- |
| ネイティブに任せる | 手前の層への表示、外を押したときに閉じること（light dismiss）、Tabキーで中身へ進めること（中身は、開いたボタンのすぐ後ろに並ぶ） |
| 自作する | `role="dialog"` と、開いたボタンを名前にする `aria-labelledby`。開くボタンの `aria-expanded`、`aria-controls`。開いたら中の最初の入力欄へフォーカスを移すこと（入力欄がなければ最初のフォーカスできる要素へ、それもなければボタンに残す）。Escキーで閉じること（変換中のEscキーと、中のメニューが受けたEscキーでは閉じない）。閉じたら開いたボタンへフォーカスを戻すこと |
| 作らない | Tabキーで外へ出たときに閉じること、フォーカスを中に閉じ込める仕組み、後ろの画面の操作やスクロールを止めること |

Tabキーで外へ出ても閉じない。メニューと違い、中で入力の途中のことがあり、Tabキーで外へ出ただけで閉じると、入力した内容を失うためである。閉じるのは、Escキーを押したときと、外を押したときにする。

閉じたら、開いたボタンへフォーカスを戻す。ただし、外の別の入力欄やボタンを押して閉じたときと、Tabキーで外へ出てから閉じたときは、フォーカスを移った先に残す。使う人が選んだ移動先を、奪い返さないためである。

置き方はメニューと同じにし、計算の処理（`lib/anchor.ts`）をメニューと共有する。anchor positioningで開いたボタンの真下・左端そろえに置き、下に入りきらないときは上に出す。対応していないブラウザでは、開いたときにボタンの位置から計算して真下に置く。重なり順の `z-` は付けない。

### 日付カレンダーの作り方

ネイティブの `<input type="date">` は、開いたカレンダーの見た目と週の始まりをブラウザが決め、単体で画面に置けない。そのため、表（`<table>`）に `role="grid"` を付けて自作し、キーボードの操作はWAI-ARIA Authoring Practices（APG）のDate Picker Dialog Exampleの中の grid に合わせる。

| 分け方 | 内容 |
| --- | --- |
| ネイティブに任せる | 表の行と列の構造（`<table>`、`<th scope="col">`、`<td>`）。日のボタンを Enter キーと Space キーで押すこと。日付の書き方（`Intl.DateTimeFormat`） |
| 自作する | 左右の矢印キーで1日、上下の矢印キーで1週移ること。Home、Endで週の始めと終わりへ移ること。PageUp、PageDownで前と次の月の同じ日へ移り（その日がなければ月末）、Shiftキーを押しながらなら1年移ること。月の端を越えたら隣の月を出すこと。roving tabindexで、Tabキーで止まる日を1つ（選んだ日、なければ今日）にすること。`min` と `max` の外へ移らないこと。月の名前を `aria-live="polite"` にし、月が変わったことを読み上げで伝えること。前の月と次の月のボタン |
| 作らない | 日付の範囲（開始日と終了日）を選ぶこと、複数の日を選ぶこと、年や月を一覧から選ぶ操作、日付のライブラリと `Temporal`（主なブラウザの対応がそろってから移る） |

曜日の見出しは「日」「月」のように1文字で書き、`abbr` に「日曜日」を付けて、読み上げでは略さない形で読ませる。各日のボタンには、日付の全体（「2026年11月24日」）を名前に付ける。月の見出しが離れていても、何月何日かが伝わる。

前の月と次の月のボタンは、選べる日のない月へ移るときに `disabled` にせず、`aria-disabled` にして押しても何もしないようにする。続けて押していたボタンが `disabled` になると、フォーカスが外れて画面の先頭に飛ぶためである（`Button` の `pending` と同じ考え方）。日付の計算の小さな関数は、`lib/date.ts` に置く。

## 一覧の操作

件数が多い一覧には、一覧の上に `ItemRange` で件数と範囲を、一覧の下に `Pagination` でページ送りを置く。決まりは [list.md](./list.md) の「件数が多い一覧」に書く。今のページは、どちらもURLのクエリから読んだ値を渡す。

### ページ送り

`Pagination` は、`<nav aria-label="ページ送り">` の中に、「前へ」、ページの番号、「次へ」をリンクで並べる。今のページは、`accent` の面と文字の太さに加えて、`aria-current="page"` で示す。全体が1ページのときは、何も描かない。

ページが多いときは、最初、最後、今の前後1ページを出し、間を「…」にする（1 … 4 5 6 … 20）。間が1ページだけのときは、「…」にせずそのページを出す。置き場所の幅が768px未満では、ページの番号を隠し、「前へ」「5 / 20」「次へ」だけにする。「5 / 20」は、読み上げでは「20ページ中 5ページ目」と伝える。「前へ」「次へ」は、読み上げでは「前のページ」「次のページ」と伝える。最初のページの「前へ」と、最後のページの「次へ」は、位置を変えずに押せない見た目（`aria-disabled`）で残す。

狭い形への切り替えは、画面の幅ではなく、置き場所の幅で決める（[layout.md](./layout.md) の「幅とレスポンシブ」）。表と一覧の切り替えと同じく、本文の領域に `@container` を付け、部品の側は `@3xl:`（768px）の条件で番号を出す。`@container` の付いた入れ物の中に置かないと、画面が広くても狭い形のままになる。

| props | 値 | 決まり |
| --- | --- | --- |
| `page` | 数値 | 今のページ。1から数える |
| `pageCount` | 数値 | 全体のページ数。1以下なら何も描かない |
| `href` | `(page: number) => string` | ページの番号から、そのページのURLを作る。クエリの名前や、1ページ目で `page` を外すこと（[list.md](./list.md) の「一覧の状態とURL」）は、使う側で決める |
| `renderLink` | `(props) => ReactNode` | ルーターのリンクで描くときに渡す。受け取った `href`、`className`、`aria-current`、`children` を、そのままリンクに渡す。省いたときは `a` で描く |
| `className` | 余白と幅のクラス | 外側の配置だけに使う |

```tsx
const page = Number(searchParams.get("page") ?? "1");
const href = (p: number) => (p === 1 ? "/documents" : `/documents?page=${p}`);

<main className="@container">
  <ItemRange total={1234} page={page} pageSize={50} />
  <ul>…</ul>
  <Pagination page={page} pageCount={25} href={href} className="mt-6" />
</main>

// ルーターのリンクで描く
<Pagination page={page} pageCount={25} href={href} renderLink={props => <Link {...props} />} />
```

### 件数と範囲

`ItemRange` は、全体の件数と、今のページで見せている範囲を「1,234件中 51〜100件」と書く。数値は3桁ごとに「,」で区切る（[writing.md](./writing.md) の「日付、数値、単位」）。全体が1ページに収まるときと、今のページに見せる項目がないときは、範囲を書かず「12件」のように件数だけにする。

| props | 値 | 決まり |
| --- | --- | --- |
| `total` | 数値 | 全体の件数 |
| `page` | 数値 | 今のページ。1から数える |
| `pageSize` | 数値 | 1ページに見せる件数 |
| `className` | 余白と幅のクラス | 外側の配置だけに使う |

## 表

表の見出しの行は、`bg-muted` の面に `text-sm font-medium text-muted-foreground` で書く。行と行の間は、`border-b` の線で区切る。1行おきに色を変える縞模様は付けない。

並べ替えのできる列は、見出しをボタンにし、並べ替えの向きを矢印のアイコンと `aria-sort` で示す。

## 禁止事項

### ボタンとリンクを取り違えない

決まり：`COMPONENTS-001`、検査：`review`

ページの移動にボタンを、操作の実行にリンクを使わない。

```tsx
// NG
<button onClick={() => router.push("/trash")}>ゴミ箱</button>
<a href="#" onClick={share}>ドキュメントを共有する</a>

// OK
<a href="/trash">ゴミ箱</a>
<button onClick={share}>ドキュメントを共有する</button>
```

### `div` をボタンにしない

決まり：`COMPONENTS-002`、検査：なし（lint の予定）

`div` や `span` に `onClick` を付けて、ボタンの代わりにしない。キーボードで押せず、読み上げでもボタンと伝わらない。共通のボタンのコンポーネントを使う。

```tsx
// NG
<div className="rounded-md bg-primary px-4 py-2" onClick={save}>保存する</div>

// OK
<Button onClick={save}>保存する</Button>
```

### 主要なボタンを2つ以上置かない

決まり：`COMPONENTS-003`、検査：`review`

1つの画面やダイアログに、`bg-primary` のボタンを2つ以上置かない。最も重要な操作の1つだけにする。

```tsx
// NG
<Button variant="primary">保存する</Button>
<Button variant="primary">ドキュメントを共有する</Button>

// OK
<Button variant="primary">保存する</Button>
<Button variant="secondary">ドキュメントを共有する</Button>
```

### 入力欄をプレースホルダだけにしない

決まり：`COMPONENTS-004`、検査：`review`

ラベルを付けずに、プレースホルダだけで入力欄の内容を伝えない。ラベルを付けて、入力欄と関連付ける。

```tsx
// NG
<input placeholder="タイトル" />

// OK
<label htmlFor="title">タイトル</label>
<input id="title" placeholder="週次の定例の議事録" />
```

### 入力のエラーを入力欄から離さない

決まり：`COMPONENTS-005`、検査：`review`

入力のエラーを、画面の上やトーストだけに出さない。その入力欄のすぐ下に出し、入力欄と関連付ける。`aria-invalid` と `aria-describedby` を付ける時機と外す時機は、[form.md](./form.md) に書く。

```tsx
// NG
<Toast>入力にエラーがあります。</Toast>

// OK
<input id="title" aria-invalid="true" aria-describedby="title-error" />
<p id="title-error" className="text-danger-text">タイトルを入力してください。</p>
```

### すべてのボタンにアイコンを付けない

決まり：`COMPONENTS-006`、検査：`review`

飾りのために、すべてのボタンや見出しにアイコンを付けない。アイコンは、文字だけでは見つけにくい操作に付ける。

```tsx
// NG
<Button><SparklesIcon />保存する</Button>
<Button><RocketIcon />ドキュメントを共有する</Button>

// OK
<Button>保存する</Button>
<Button><ShareIcon />ドキュメントを共有する</Button>
```

### 目的に届いていない状態を、目的に届いた状態と同じ色で塗らない

決まり：`COMPONENTS-007`、検査：`review`

書き終えていない下書きのように、シナリオの目的にまだ届いていない状態のバッジを、`info` のような色の付いたくくりで塗らない。目的に届いた状態と同じ重さに見え、見分けにくくなる。灰色の `inactive` で塗る。

```tsx
// NG
<span className="rounded-sm bg-info-surface px-2 py-1 text-xs text-info-surface-foreground">下書き</span>

// OK
<span className="rounded-sm bg-inactive-surface px-2 py-1 text-xs text-inactive-surface-foreground">下書き</span>
```

### 対応が必要な通知をトーストで消さない

決まり：`COMPONENTS-008`、検査：`review`

アップロードの失敗のように、利用者の対応が必要な通知を、数秒で消えるトーストにしない。バナーとして残す。

```tsx
// NG
toast("アップロードできませんでした。");

// OK
<Banner variant="danger">アップロードできませんでした。時間をおいてもう一度アップロードしてください。</Banner>
```

### 何にでもトーストを出さない

決まり：`COMPONENTS-009`、検査：`review`

画面を見れば結果が分かる操作に、トーストを出さない。タブを切り替えた、フォルダを開いた、のような操作には要らない。

```tsx
// NG
<Tabs onChange={() => toast("タブを切り替えました。")}>…</Tabs>

// OK
<Tabs>…</Tabs>
```

### 読み込み中に配置を崩さない

決まり：`COMPONENTS-010`、検査：`review`

内容の読み込み中に、画面の真ん中にスピナーだけを出さない。読み込んだ後と同じ配置のスケルトンを出す。

```tsx
// NG
{loading ? <Spinner /> : <DocumentList />}

// OK
{loading ? <DocumentListSkeleton /> : <DocumentList />}
```

### 取得の失敗を空の状態として見せない

決まり：`COMPONENTS-011`、検査：`review`

取得に失敗したときに、「まだドキュメントがありません。」のような空の状態を見せない。エラーの状態として、もう一度読み込む手段を示す。

```tsx
// NG
{error || documents.length === 0 ? <p>まだドキュメントがありません。</p> : <DocumentList />}

// OK
{error ? (
  <ErrorState onRetry={retry} />
) : documents.length === 0 ? (
  <EmptyState message="まだドキュメントがありません。" actionLabel="ドキュメントを作成する" onAction={create} />
) : (
  <DocumentList />
)}
```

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

### 操作が1つだけのメニューを作らない

決まり：`COMPONENTS-014`、検査：`review`

操作が1つしかないのに、メニューの中に入れない。直接押せるボタンにする。

```tsx
// NG
<Menu>
  <MenuItem>ドキュメントを共有する</MenuItem>
</Menu>

// OK
<Button>ドキュメントを共有する</Button>
```

### 破壊的な操作をメニューの途中に置かない

決まり：`COMPONENTS-015`、検査：`review`

削除のような破壊的な操作を、ほかの項目の間に置かない。区切り線のあと、末尾に置く。

```tsx
// NG
<Menu>
  <MenuItem>名前を変更する</MenuItem>
  <MenuItem>削除する</MenuItem>
  <MenuItem>複製する</MenuItem>
</Menu>

// OK
<Menu>
  <MenuItem>名前を変更する</MenuItem>
  <MenuItem>複製する</MenuItem>
  <MenuSeparator />
  <MenuItem variant="danger">削除する</MenuItem>
</Menu>
```

### 確認のダイアログで、実行のボタンにフォーカスを置かない

決まり：`COMPONENTS-016`、検査：`review`

取り消せない操作の確認のダイアログを開いた直後に、実行のボタンにフォーカスを置かない。Enterキーを押しただけで実行されてしまう。キャンセルのボタンに置く。

```tsx
// NG：開いた直後に、実行のボタンへフォーカスを移す
dialogRef.current?.showModal();
deleteButtonRef.current?.focus();

// OK：ConfirmDialog は、開いた直後のフォーカスをキャンセルのボタンに置く
<ConfirmDialog
  open={open}
  onClose={() => setOpen(false)}
  title="このドキュメントを完全に削除しますか？"
  description="完全に削除すると元に戻せません。"
  confirmLabel="完全に削除する"
  confirmVariant="danger"
  onConfirm={remove}
/>
```

### 必須の項目を記号だけで示さない

決まり：`COMPONENTS-017`、検査：`review`

必須の項目を、`*` のような記号だけで示さない。ラベルの後ろに「必須」と書く。

```tsx
// NG
<label htmlFor="title">タイトル*</label>

// OK
<label htmlFor="title">タイトル<span className="text-muted-foreground">（必須）</span></label>
```

### 表に縞模様を付けない

決まり：`COMPONENTS-018`、検査：なし（lint の予定）

表の行を、1行おきに色を変える縞模様にしない。行の区切りは `border-b` の線で示す。

```tsx
// NG
<tr className="even:bg-muted">…</tr>

// OK
<tr className="border-b">…</tr>
```

### 入力欄の種類を内容に合わせ忘れない

決まり：`COMPONENTS-019`、検査：`review`

メールアドレスや数値の入力欄を、`type="text"` のままにしない。スマートフォンで、入力に合ったキーボードが出ない。`type`、`inputMode`、`autoComplete` を内容に合わせる。

```tsx
// NG
<input id="share-email" type="text" />

// OK
<input id="share-email" type="email" autoComplete="email" />
<input id="page-count" type="text" inputMode="numeric" />
```

### `div` でダイアログを作らない

決まり：`COMPONENTS-020`、検査：なし（lint の予定）

`div` に `role="dialog"` を付け、暗幕と重なり順を自分で組んだダイアログを作らない。ダイアログの外を操作できなくすることや、Escキーで閉じることを、すべて自作することになる。ネイティブの `<dialog>` を `showModal()` で開く。

```tsx
// NG
<div className="fixed inset-0 z-40 bg-overlay/50">
  <div role="dialog" aria-modal="true" className="rounded-lg bg-popover shadow-lg">…</div>
</div>

// OK
<dialog ref={dialogRef} className="rounded-lg bg-popover shadow-lg backdrop:bg-overlay/50">…</dialog>
// 開くときは dialogRef.current?.showModal()
```

### フォーカスの管理のためにヘッドレスのライブラリを入れない

決まり：`COMPONENTS-021`、検査：なし（lint の予定）

ダイアログ、タブ、メニューのフォーカスの管理とキーボードの操作のために、RadixやBase UIのようなヘッドレスのライブラリを入れない。配る部品の依存が増える。ネイティブの機能に、足りない分の自作を足す。

```tsx
// NG
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";

// OK
<button type="button" popoverTarget="document-menu" aria-haspopup="menu">…</button>
<div id="document-menu" popover="auto" role="menu">…</div>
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

### メニューにサブメニューを作らない

決まり：`COMPONENTS-023`、検査：`review`

メニューの項目の中に、さらにメニューを作らない。操作が深い階層に隠れ、キーボードでもたどりにくい。メニューを分けるか、画面に直接置く。

```tsx
// NG
<Menu>
  <MenuItem>名前を変更する</MenuItem>
  <SubMenu label="移動する">
    <MenuItem>フォルダに移動する</MenuItem>
  </SubMenu>
</Menu>

// OK
<Menu>
  <MenuItem>名前を変更する</MenuItem>
  <MenuItem>フォルダに移動する</MenuItem>
</Menu>
```

### ツールチップに押せるものや大事な情報を入れない

決まり：`COMPONENTS-024`、検査：`review`

ツールチップの中に、リンクやボタンのような押せるものや、操作に欠かせない情報を入れない。タッチの画面ではツールチップが出ず、押すことも読むこともできない。押せるものは画面に直接置き、大事な情報は本文に書く。`content` は文字列だけを受け取る。

```tsx
// NG：ツールチップでしか、保存の期限が分からない
<Tooltip content="下書きは30日後に消えます。">
  <Button variant="ghost" size="icon" aria-label="下書きを保存する"><SaveIcon aria-hidden="true" className="size-4" /></Button>
</Tooltip>

// OK：大事な情報は本文に書き、ツールチップには名前だけを出す
<p className="text-sm text-muted-foreground">下書きは30日後に消えます。</p>
<Tooltip content="下書きを保存する">
  <Button variant="ghost" size="icon" aria-label="下書きを保存する"><SaveIcon aria-hidden="true" className="size-4" /></Button>
</Tooltip>
```

### 保存のボタンで反映する選択にスイッチを使わない

決まり：`COMPONENTS-025`、検査：`review`

フォームの中で、保存のボタンを押すまで反映しない選択に、スイッチを使わない。押した時点で反映したように見え、保存せずに画面を離れてしまう。保存のボタンで反映する選択には、チェックボックスを使う。スイッチは、押した時点で反映する設定だけに使う。

```tsx
// NG：保存のボタンを押すまで反映しないのに、スイッチで置く
<form onSubmit={save}>
  <Label htmlFor="share-public">リンクを知っている人に公開する</Label>
  <Switch id="share-public" checked={draft.public} onChange={checked => setDraft({ ...draft, public: checked })} />
  <Button type="submit" variant="primary">保存する</Button>
</form>

// OK：保存のボタンで反映する選択は、チェックボックスで置く
<form onSubmit={save}>
  <input id="share-public" type="checkbox" name="public" defaultChecked={draft.public} />
  <Label htmlFor="share-public">リンクを知っている人に公開する</Label>
  <Button type="submit" variant="primary">保存する</Button>
</form>

// OK：押した時点で反映する設定は、スイッチで置く
<Label htmlFor="notify-email">メールで通知する</Label>
<Switch id="notify-email" checked={notifyEmail} onChange={checked => saveSettings({ notifyEmail: checked })} />
```

### アコーディオンの開閉の行に見出しを入れない

決まり：`COMPONENTS-026`、検査：`review`

アコーディオンの開閉の行（`summary`）の中に、`h2` や `h3` のような見出しを置かない。`summary` はボタンとして読み上げられ、中の見出しは、読み上げの見出しの一覧に出ないことがある。見出しはアコーディオンの前に置き、開閉の行は文字だけにする。

```tsx
// NG
<details>
  <summary><h3>共有したリンクを止めるには</h3></summary>
  …
</details>

// OK
<h2>よくある質問</h2>
<Accordion>
  <AccordionItem label="共有したリンクを止めるには">…</AccordionItem>
</Accordion>
```
