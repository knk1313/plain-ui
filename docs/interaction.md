# インタラクション

このドキュメントでは、操作の前、処理中、操作の後の振る舞いと、状態の見た目、権限と状態による操作の出し分け、動きを決める。

操作の前に結果を予測でき、操作の後に何が起きたかが分かるようにする。失敗したときは、作業を続けられる手段を用意する。

## 操作の前

取り消せない操作は、実行する前に、対象と影響を伝える。あとから取り消せる軽い操作は、その場で実行し、必要なら「元に戻す」を用意する。

## 処理中

操作を受け付けたことを、押した場所の近くで示す。「保存中」のように進み具合を伝え、同じ操作をもう一度実行できないようにする。処理中も、入力した内容と、画面のスクロールの位置を保つ。フォームの送信中の示し方と、二重に送信しない決まりは、[form.md](./form.md) の「送信中と送信後」に書く。

## 結果と復帰

結果は、操作した場所で分かるようにする。保存した後なら、編集の画面を閉じて、更新された内容を見せる。結果が画面から分かりにくい場合は、「保存しました。」のように短く補う。

失敗したら、入力した内容を保ったまま、どこを直すか、もう一度試せるかを示す。フォームを送信した後の成功と失敗の伝え方は、[form.md](./form.md) の「送信中と送信後」に書く。

## 状態の見た目

フォーカスは、`focus-visible:ring-2 focus-visible:ring-ring` で示す。マウスで押したときには出さず、キーボードで移動したときに出す。

hoverでは、面の色だけを変える。主要なボタンは `hover:bg-primary/90`、`secondary` の面のボタンは `hover:bg-muted` にする。面のないボタン、メニューの項目、一覧の行は、薄い `hover:bg-secondary` にし、選択中の色（`accent`）と見分けられるようにする。hoverと押せない状態の不透明度は、状態を示すためのもので、文字を薄くしたり面を透かしたりする使い方には当たらない。hoverは押せることを補う表示なので、hoverでしか見えない情報や操作を作らない。タッチの画面にはhoverがない。

押せない状態は、不透明度を下げ、カーソルを禁止の形にして示す（`opacity-50`、`cursor-not-allowed`）。ボタンは、`Button` の `disabled` で押せなくする。`Button` は `disabled` の属性ではなく `aria-disabled` で描き、フォーカスは止めたまま、押す操作と送信だけを止める。`disabled` の属性にすると、フォーカスが止まらず、押せないことも理由も読み上げで伝わらない。押せない状態にするときは、押せない理由を近くに書き（`text-sm text-muted-foreground`）、`aria-describedby` でボタンに結ぶ。処理中は、ボタンの中の「保存中」のような文言が理由になる。理由を書けないなら、押せるままにして、押したときに足りないものを伝える。権限や対象の状態によって使えない操作は、[権限と状態による出し分け](#権限と状態による出し分け)に従う。

マウスのカーソルは、押せる要素で指の形（`cursor-pointer`）、押せない状態で `cursor-not-allowed`、ドラッグできる要素で `cursor-grab`（つかんでいる間は `cursor-grabbing`）にする。ボタンの指の形は `tokens.css` が既定にしているので、ボタンごとに書かなくてよい。タッチの画面にはカーソルがないので、カーソルの形だけで押せることや状態を伝えない。

状態が変わっても、要素の幅と位置を変えない。文言が変わるボタンは、長いほうの文言の幅を保つ。横に並ぶタブのように、太さを変えると幅が変わる要素は、選択の状態を線と色で示し、文字の太さは変えない。

## 権限と状態による出し分け

利用者の権限や対象の状態によって使えない操作を、隠すか、押せなくして理由を書くかを決める。利用者が、なぜ操作できないのか、どうすれば操作できるのかを分かるようにする。

### 権限

権限がなくて使えない画面の中の操作（「共有する」「削除する」など）は、その人が権限を得られる見込みがあるかで、押せなくするか隠すかを分ける。管理者に頼めば得られる、プランを変えれば使えるなど、見込みがあるなら、操作を押せなくして、押せない理由と権限の得方を近くに書く。見込みがないなら、操作を隠す。行の操作のメニュー（`Menu`）の項目と、ナビゲーションのメニューの項目も、画面の中の操作として、この基準に従う。`Menu` の項目は、`MenuItem` の `disabled` と `description` で、押せなくして理由と権限の得方を項目の下に書く（[components.md](./components.md) の「メニュー」）。ナビゲーションのメニューの項目は、`NavLink` の `disabled` と `description` で、同じように書く（[navigation.md](./navigation.md)の「メニュー項目」）。

### 読み取り専用の画面

閲覧だけできる人に、編集の画面を見せるときは、入力欄をやめて、値を文字で見せる。項目の名前と値は、`dl`、`dt`、`dd` で組にする。押せない入力欄（`disabled`）は、文字が薄く読みにくい。書き換えられない入力欄（`readOnly`）は、入力できるように見える。

画面の上部（ページの見出しの下）に、`Banner` の `info` で、「閲覧のみ」であること、その理由、権限の得方を書く。権限を得られる見込みがないときは、権限の得方を省き、「閲覧のみ」と理由だけを書く。

保存のような編集の操作は、画面に置かない。押せない理由と権限の得方は、バナーがまとめて伝えるため、操作ごとに押せなくして理由を書く必要はない。

```tsx
<h1>週次の定例の議事録</h1>
<Banner variant="info">閲覧のみです。このドキュメントを編集する権限がありません。編集するには、ドキュメントの所有者に編集の権限を依頼してください。</Banner>
<dl className="space-y-4">
  <div>
    <dt className="text-sm text-muted-foreground">タイトル</dt>
    <dd>週次の定例の議事録</dd>
  </div>
</dl>
```

### 状態

下書き、ゴミ箱の中のような対象の状態によってできない操作は、状態が変われば使えるかで、隠すか押せなくするかを分ける。

- **その状態では意味のない操作**は、隠す。ゴミ箱の中のドキュメントには、「元に戻す」と「完全に削除する」だけを置き、編集や共有、移動は置かない
- **状態が変われば使える操作**は、押せなくして、押せない理由と、使えるようにする方法を近くに書く。ほかの人が編集している間は、ゴミ箱に移動できない、などである

入力が足りないために送信できないときは、状態ではなく入力の確かめ方として扱い、「理由を書かずに押せなくしない」と [form.md](./form.md) に従う。

## 動き

動きは、状態の変化を分かりやすくするときだけに使う。動きだけで状態を伝えず、文言か表示の変化でも分かるようにする。長さは150〜200ms（`duration-150`、`duration-200`）にし、動かすのは不透明度と位置（`transition-opacity`、`transition-transform`）だけにする。

処理中を示すスピナーの回転と、値なしのプログレスの明滅だけは例外で、処理が終わるまで続けてよい（`animate-spin`、`animate-pulse`）。

利用者がOSで動きを減らす設定にしている場合は、動きを止める（`motion-reduce:transition-none`、スピナーと値なしのプログレスは `motion-reduce:animate-none`）。

## 禁止事項

### 軽い操作に確認のダイアログを出さない

決まり：`INTERACTION-001`、検査：`review`

あとから取り消せる軽い操作に、確認のダイアログを出さない。その場で実行し、「元に戻す」を用意する。

```tsx
// NG
<Button onClick={() => confirm("ゴミ箱に移動しますか？") && moveToTrash(id)}>ゴミ箱に移動する</Button>

// OK
<Button onClick={() => { moveToTrash(id); toast("ゴミ箱に移動しました。", { action: { label: "元に戻す", onClick: () => restore(id) } }); }}>
  ゴミ箱に移動する
</Button>
```

あとから取り消せる操作に確認のダイアログを出すのは、次の2つだけにする。実行のボタンは `primary` にする（[components.md](./components.md) の「ダイアログ」）。

- **まとめて行う影響の大きい操作**：3件をゴミ箱に移動する、のように、選んだ何件もの対象に一度に行う操作。全件を選んだことに気づかないまま実行すると、元に戻す手間が大きい
- **ほかの人に影響する操作**：共有をやめる、のように、自分が元に戻すまでの間に、ほかの人の作業が止まる操作

1件の対象に行い、自分にしか影響しない取り消せる操作には、確認を出さない。

```tsx
// OK：まとめて行う影響の大きい操作。タイトルに件数を書く（list.md の「複数選択とまとめての操作」）
<ConfirmDialog
  open={trashOpen}
  onClose={() => setTrashOpen(false)}
  title="3件のドキュメントをゴミ箱に移動しますか？"
  description="ゴミ箱のドキュメントは、30日後に完全に削除されます。それまではゴミ箱から元に戻せます。"
  confirmLabel="ゴミ箱に移動する"
  confirmVariant="primary"
  onConfirm={() => moveToTrash(selectedIds)}
/>
```

### 取り消せない操作を確認なしで実行しない

決まり：`INTERACTION-002`、検査：`review`

完全な削除のような取り消せない操作を、確認なしで実行しない。実行する前に、対象と影響を伝える。

```tsx
// NG
<Button onClick={() => deletePermanently(id)}>完全に削除する</Button>

// OK
<Button onClick={() => setConfirmOpen(true)}>完全に削除する</Button>
<ConfirmDialog
  open={confirmOpen}
  onClose={() => setConfirmOpen(false)}
  title="このドキュメントを完全に削除しますか？"
  description="完全に削除すると元に戻せません。"
  confirmLabel="完全に削除する"
  confirmVariant="danger"
  onConfirm={() => deletePermanently(id)}
/>
```

### 受け付けたことを示さないままにしない

決まり：`INTERACTION-003`、検査：`review`

押した後に、何も変わらないままにしない。押した場所の近くで、処理中であることを示す。

```tsx
// NG
<Button onClick={save}>保存する</Button>

// OK
// pending の間は、スピナーと「保存中」を出し、押しても何もしない（components.md の props）
<Button onClick={save} pending={saving} pendingLabel="保存中">
  保存する
</Button>
```

### 処理中に入力内容や位置を失わない

決まり：`INTERACTION-004`、検査：`review`

処理中や処理の後に、入力した内容を消したり、画面を先頭に戻したりしない。

```tsx
// NG：保存のたびにフォームを作り直し、先頭に戻す
await save(values);
form.reset();
window.scrollTo(0, 0);

// OK：入力した内容と位置を保つ
await save(values);
```

### 結果を別の場所でだけ伝えない

決まり：`INTERACTION-005`、検査：`review`

保存した後に、別の画面へ移って、トーストだけで結果を伝えない。操作した場所で、更新された内容を見せる。

```tsx
// NG
await save(values);
router.push("/documents");
toast("保存しました。");

// OK：編集を閉じて、その場で更新された内容を見せる
await save(values);
setEditing(false);
```

### 失敗したときに入力内容を消さない

決まり：`INTERACTION-006`、検査：`review`

保存に失敗したときに、入力した内容を消さない。内容を保ったまま、直す場所と、もう一度試す手段を示す。

```tsx
// NG
catch { form.reset(); toast("エラーが発生しました。"); }

// OK
catch { setError("保存できませんでした。時間をおいてもう一度保存してください。"); }
```

### hoverでしか見えない操作を作らない

決まり：`INTERACTION-007`、検査：`review`

hoverしたときだけ現れるボタンを作らない。タッチの画面では押せず、キーボードでも見つけにくい。

```tsx
// NG
<li className="group">
  週次の定例の議事録
  <Button variant="danger" className="opacity-0 group-hover:opacity-100">削除する</Button>
</li>

// OK：行の操作は、いつも見えるメニューのボタンにまとめる
<li>
  週次の定例の議事録
  <Menu label="週次の定例の議事録の操作" icon={<EllipsisIcon aria-hidden="true" className="size-4" />}>
    <MenuItem onClick={rename}>名前を変更する</MenuItem>
    <MenuSeparator />
    <MenuItem variant="danger" onClick={moveToTrash}>削除する</MenuItem>
  </Menu>
</li>
```

### 理由を書かずに押せなくしない

決まり：`INTERACTION-008`、検査：`review`

送信のボタンは、理由の説明なしで押せなくしない。押せるまま残し、押したら足りないものを伝える。押したときに入力を確かめる決まりは、[form.md](./form.md) に書く。

```tsx
// NG
<Button disabled={!isValid}>ドキュメントを共有する</Button>

// OK
<Button onClick={submit}>ドキュメントを共有する</Button>
// 押したときに「共有するメールアドレスを入力してください。」と入力欄の下に出す
```

権限がなくて使えない操作は、次の「権限を得られる操作を、隠したり理由なしで押せなくしたりしない」に従う。

### 権限を得られる操作を、隠したり理由なしで押せなくしたりしない

決まり：`INTERACTION-009`、検査：`review`

管理者に頼めば得られる、プランを変えれば使えるなど、権限を得られる見込みのある操作を、隠したり、理由を書かずに押せなくしたりしない。利用者は、その操作があることも、どうすれば使えるかも分からない。押せなくして、押せない理由と権限の得方を近くに書く。見込みのない操作は、押せないまま見せずに隠す。

```tsx
// NG：管理者に頼めば共有できるのに、隠す
{canShare && <Button>ドキュメントを共有する</Button>}

// NG：理由と権限の得方を書かずに押せなくする
<Button disabled={!canShare}>ドキュメントを共有する</Button>

// OK：見込みがあるなら、押せなくして、理由と権限の得方を近くに書く
<Button disabled={!canShare} aria-describedby="share-help">ドキュメントを共有する</Button>
{!canShare && <p id="share-help" className="text-sm text-muted-foreground">共有するには、編集の権限が必要です。ワークスペースの管理者に依頼してください。</p>}

// OK：見込みがないなら、隠す
{canDeleteWorkspace && <Button variant="danger">ワークスペースを削除する</Button>}
```

画面の全体が閲覧のみのときは、操作ごとに理由を書かず、[読み取り専用の画面](#読み取り専用の画面)に従い、バナーでまとめて伝える。

### hoverで大きくしたり浮かせたりしない

決まり：`INTERACTION-010`、検査：なし（lint の予定）

hoverしたときに、`hover:scale-105` や `hover:-translate-y-1` で要素を大きくしたり浮かせたりしない。周りの配置がずれて見え、押す位置も変わる。

```tsx
// NG
<div className="rounded-lg border bg-card transition-all hover:-translate-y-1 hover:scale-105 hover:shadow-xl">…</div>

// OK
<Card>…</Card>
```

### 長く派手な動きを付けない

決まり：`INTERACTION-011`、検査：なし（lint の予定）

`transition-all duration-500` のような長い動きや、`animate-bounce` のような目を引く動き、ページを開いたときのフェードインを付けない。150〜200msで、不透明度か位置だけを動かす。

```tsx
// NG
<section className="animate-in fade-in slide-in-from-bottom-8 duration-700">…</section>
<button className="transition-all duration-500">保存する</button>

// OK：出るときだけ、不透明度を150msで変える。動きを減らす設定では動かさない（Toast と同じ）
<div className="transition-opacity duration-150 starting:opacity-0 motion-reduce:transition-none">…</div>
```

### 動きを減らす設定を無視しない

決まり：`INTERACTION-012`、検査：なし（lint の予定）

OSで動きを減らす設定にしている利用者にも、同じ動きを見せない。`motion-reduce:` で動きを止める。

```tsx
// NG
<div className="transition-transform duration-200">…</div>

// OK
<div className="transition-transform duration-200 motion-reduce:transition-none">…</div>
```

### フォーカスの表示を消さない

決まり：`INTERACTION-013`、検査：なし（lint の予定）

`outline-none` だけを書いて、フォーカスの表示を消さない。消すなら、`ring` で代わりの表示を付ける。

```tsx
// NG
<button className="outline-none">保存する</button>

// OK
<button className="outline-none focus-visible:ring-2 focus-visible:ring-ring">保存する</button>
```

### 状態で幅を変えない

決まり：`INTERACTION-014`、検査：`review`

「保存する」から「保存中」のように文言が変わるときに、ボタンの幅を変えない。周りの要素がずれる。長いほうの文言を見えないまま重ねて、幅を保つ。`Button` では、`pending` と `pendingLabel` を使えば、部品が重ねる。

```tsx
// NG
<Button>{saving ? "保存中" : "保存する"}</Button>

// OK：pending を使う。Button が2つの文言を重ね、長いほうの幅を保つ
<Button pending={saving} pendingLabel="保存中">保存する</Button>
```

### 横に並ぶ要素の太さを、選択で変えない

決まり：`INTERACTION-015`、検査：`review`

横に並ぶタブなどで、選択した項目だけを `font-semibold` にしない。文字の幅が変わり、隣の項目がずれる。選択は線と色で示す。

```tsx
// NG
<a role="tab" aria-selected="true" className="font-semibold">内容</a>
<a role="tab" aria-selected="false" className="font-normal">履歴</a>

// OK：Tab を使う。選択は、文字の太さを変えずに、下の線と文字の色で示す
<Tabs value={tab} onChange={setTab}>
  <TabList aria-label="ドキュメント">
    <Tab value="content">内容</Tab>
    <Tab value="history">履歴</Tab>
  </TabList>
  …
</Tabs>
```

### 押せない要素を指の形にしない

決まり：`INTERACTION-016`、検査：`review`

押しても何も起きない要素に、`cursor-pointer` を付けない。押せると思わせてしまう。

```tsx
// NG
<div className="cursor-pointer rounded-lg border bg-card p-4">…</div>

// OK
<Card>…</Card>
```

### 処理中をカーソルだけで示さない

決まり：`INTERACTION-017`、検査：`review`

処理中を、`cursor-wait` だけで示さない。タッチの画面では見えず、読み上げでも伝わらない。押した場所の近くで、文言とスピナーで示す。

```tsx
// NG
<body className="cursor-wait">…</body>

// OK
<Button pending pendingLabel="保存中">保存する</Button>
```

### ドラッグできる要素のカーソルを、ふつうの矢印のままにしない

決まり：`INTERACTION-018`、検査：`review`

ドラッグで並べ替えられる要素を、ふつうの矢印のカーソルのままにしない。つかめることが分からない。

```tsx
// NG
<li draggable>…</li>

// OK
<li draggable className="cursor-grab active:cursor-grabbing">…</li>
```

### 閲覧だけできる人に、入力欄で見せない

決まり：`INTERACTION-019`、検査：`review`

閲覧だけできる人に、押せない入力欄（`disabled`）や、書き換えられない入力欄（`readOnly`）で値を見せない。押せない入力欄は文字が薄く読みにくく、書き換えられない入力欄は入力できるように見える。入力欄をやめて、値を文字で見せる。

```tsx
// NG
<Label htmlFor="title">タイトル</Label>
<Input id="title" value="週次の定例の議事録" disabled />

// OK
<dl>
  <div>
    <dt className="text-sm text-muted-foreground">タイトル</dt>
    <dd>週次の定例の議事録</dd>
  </div>
</dl>
```

### 閲覧のみであることを伝えずに、編集の操作をなくさない

決まり：`INTERACTION-020`、検査：`review`

閲覧だけできる人の画面で、入力欄や保存のボタンをなくしたまま、閲覧のみであることを伝えずにおかない。利用者は、なぜ編集できないのか、どうすれば編集できるのかが分からない。画面の上部のバナーに、「閲覧のみ」であること、その理由、権限の得方を書く。

```tsx
// NG：編集の操作がないことしか分からない
<h1>週次の定例の議事録</h1>
<dl>…</dl>

// OK
<h1>週次の定例の議事録</h1>
<Banner variant="info">閲覧のみです。このドキュメントを編集する権限がありません。編集するには、ドキュメントの所有者に編集の権限を依頼してください。</Banner>
<dl>…</dl>
```

### その状態で意味のない操作を、押せないまま並べない

決まり：`INTERACTION-021`、検査：`review`

ゴミ箱の中のドキュメントに、編集や共有、移動のような、その状態では意味のない操作を、押せないまま並べない。使えない操作が並び、使える操作を見つけにくくなる。その状態で使える操作だけを置く。

```tsx
// NG
<Button disabled>編集する</Button>
<Button disabled>共有する</Button>
<Button>元に戻す</Button>
<Button variant="danger">完全に削除する</Button>

// OK
<Button>元に戻す</Button>
<Button variant="danger">完全に削除する</Button>
```

### 状態が変われば使える操作を、隠したり理由なしで押せなくしたりしない

決まり：`INTERACTION-022`、検査：`review`

状態が変われば使える操作を、隠したり、理由を書かずに押せなくしたりしない。利用者は、その操作があることも、いつ使えるのかも分からない。押せなくして、押せない理由と、使えるようにする方法を近くに書く。

```tsx
// NG：ほかの人が編集している間、隠す
{!editingByOthers && <Button>ゴミ箱に移動する</Button>}

// NG：理由を書かずに押せなくする
<Button disabled={editingByOthers}>ゴミ箱に移動する</Button>

// OK
<Button disabled={editingByOthers} aria-describedby="trash-help">ゴミ箱に移動する</Button>
{editingByOthers && <p id="trash-help" className="text-sm text-muted-foreground">ほかの人が編集しているため、ゴミ箱に移動できません。編集が終わると移動できます。</p>}
```
