# チャットのメッセージ

AIやチャットのやり取りで、送ったメッセージと返答を並べる区画の決まりを書く。メッセージの並びは部品にしていない。見本のページのチャットアプリ（`playground/chat/src/Chat.tsx` と `Markdown.tsx`）で、`Composer`、`ComposerAttachments`、`ComposerPanel`、`ReplyLoader` と組み合わせて組んでいる。チャットの画面を作るときは、見本を写して使い、この決まりに合わせる。

入力欄のまわりの決まりは [コンポーザー](./composer.md)、[コンポーザーの添付ファイル](./composer-attachments.md)、[コンポーザーパネル](./composer-panel.md)に、返答を待っている間の示し方は [返答ローダー](./reply-loader.md) に書く。

## 吹き出しの色と幅

自分の送ったメッセージは右に、返答は左に寄せた吹き出しにする。

| メッセージ | 寄せ方 | 面 | 反対側の余白 |
| --- | --- | --- | --- |
| 自分の送ったメッセージ | 右（`ml-auto`、`items-end`） | `bg-secondary` と `text-secondary-foreground` | 左に `pl-8` |
| 返答 | 左（`items-start`） | `border`、`bg-card`、`text-card-foreground` | 右に `pr-8` |

吹き出しの1行は、`max-w-prose` までにする。長い行は読みにくいためである。幅の上限は `li` に付け、吹き出しには `max-w-full` を付ける。長い行のコードを含む返答でも、吹き出しが画面の右へはみ出さないようにするためである。反対側の余白（`pl-8`、`pr-8`）は、狭い画面で吹き出しが幅いっぱいに広がっても、左右のどちらに寄っているかが分かるように残す。

吹き出しの内側は `px-4 py-2` にし、本文は `text-base leading-relaxed` で書く。吹き出しの角は `rounded-lg` にし、メッセージどうしは `space-y-6` で離す。吹き出しの色に、状態の色（`danger`、`success` など）や `primary` を使わない。どちらが送ったかは、状態ではないためである。

## 送った人の見出し

メッセージごとに、先頭に見えない見出し（`h2` の `sr-only`）を置き、送った人を「あなた」「返答」と書く。目で見る人は、吹き出しの位置と色で送った人を見分けられるが、読み上げでは位置も色も伝わらない。見出しがあれば、メッセージの区切りと送った人が分かり、見出しで次のメッセージへ移れる（COMPONENTS-109）。

メッセージの並びは、`<ol aria-label="メッセージ">` にし、1件ずつ `li` に入れる。会話の名前は、並びの上の `h1` に書く。

## 複数のエージェントとの会話

1つの会話に複数のAIのエージェントが加わるときは、返答の見出しを見えるようにし、アバター（`Avatar` の `size="sm"`、`decorative`）とエージェントの名前を書く（`text-sm font-medium`）。返答はどれも左に寄るので、位置と色ではどのエージェントの返答かを見分けられないためである（COMPONENTS-127）。自分の送ったメッセージは、見えない見出しの「あなた」のままにし、吹き出しの下に送った相手（「ライターへ」）を `text-xs text-muted-foreground` で書く。

会話の名前（`h1`）の下に、加わっているエージェントの名前と役割を並べる。送る相手は、入力欄の上の `Select`（「送る相手」）で選ぶ。

返答の中では、考えた過程（[エージェントの考え](./agent-thinking.md)）、ウェブ検索の結果（[ウェブ検索の結果](./web-search-results.md)）、作業の手順（[エージェントの進み](./agent-steps.md)）を、この順で本文の吹き出しの上に置く。手順の一覧の名前には、エージェントの名前を入れる（「リサーチの作業の手順」）。生成が終わった返答の読み上げでは、全文の前にエージェントの名前を付ける（「ライター：…」）。見本は、`playground/screens/src/AgentChat.tsx`（Storybookの `見本のページ/複数のエージェントとのチャット`）にある。

```tsx
<li className="flex max-w-prose flex-col items-start gap-2 pr-8">
  <h2 className="flex items-center gap-2 text-sm font-medium leading-tight">
    <Avatar name="リサーチ" size="sm" decorative />
    リサーチ
  </h2>
  <AgentThinking thinking={false} seconds={9}>{thought}</AgentThinking>
  <WebSearchResults queries={queries} results={results} />
  <div className="rounded-lg border bg-card px-4 py-2">…</div>
</li>
```

## 読み上げ

メッセージの並びを、`role="log"` や `aria-live` の領域にしない（COMPONENTS-105、[reply-loader.md](./reply-loader.md#生成の途中の文を読み上げさせない) の COMPONENTS-067）。返答の生成中は文が少しずつ増えるので、増えるたびに読み上げが割り込み、入力も操作もできなくなる。読み上げは、次のように分ける。

| 時機 | 読み上げ | 置く場所 |
| --- | --- | --- |
| 返答を待っている間 | 「返答を生成しています」を1回だけ | `ReplyLoader`（並びの末尾） |
| 生成中 | 読まない。途中の文の吹き出しには `aria-busy` を付ける | なし（COMPONENTS-067） |
| 生成が終わったとき | 記号を外した返答の全文を1回だけ | 置いたままの見えない `aria-live="polite"` の領域 |
| 生成を止めたとき | それまでの返答の全文と「生成を止めました」を1回だけ | 同じ領域 |

読み上げの全文は、Markdownの記号（`**`、`` ` ``、` ``` `）を外し、リンクは文字だけにする。生成が終わる前に別の会話へ移ったときは、移った先の会話の返答だけを読み上げる。会話を移ったら、前の会話の読み上げの文を空にする。

## 生成を止めた後

「生成を止める」を押したら、それまでに出た返答の文を消さずに残し、吹き出しの下に「生成を止めました」と書く（`text-xs text-muted-foreground`）。途中まででも、読んで使える内容があるためである（COMPONENTS-106）。送信中に止めて、返答の文がまだないときは、空の吹き出しを出さずに「生成を止めました」だけを残す。

止めたときは、それまでの返答の全文に「生成を止めました」を続けて、読み上げの領域へ1回だけ入れる。生成中の文は読み上げていないので、何が残ったかを読み上げでも分かるようにするためである。「生成を止めました」だけを読ませて、残った文を読ませないことはしない。

## 返答の書き方

返答の本文は、[writing.md](../writing.md) の文体に従う。です・ます調で書き、結論を先に書く。絵文字や感嘆符で調子を強めない（WRITING-014）。宣伝の言葉を使わない（WRITING-015）。日付、数値、単位は「日付、数値、単位」の書き方にする。返答の中でも、画面の用語は [glossary.md](../glossary.md) の用語にそろえる。

返答の本文は、小さな範囲のMarkdownで書き、見本の `Markdown.tsx` で描く。読むのは、段落、箇条書き（「- 」）、強調（`**`）、インラインコード、コードブロック、リンクだけである。表、見出し、番号付きの箇条書き、入れ子の箇条書きは描かない。リンクは `http` と `https` だけを受け、ほかは文字のまま出す。強調は太さ（`font-semibold`）で表し、色では強調しない（[typography.md](../typography.md)）。リンクは `TextLink` の `external` で描く。

## コードブロック

コードは、インラインコードもコードブロックも、等幅の書体（`font-mono`）で書く（COMPONENTS-107）。本文の書体で書くと、字の幅がそろわず、字下げや桁の位置が崩れる。インラインコードは `rounded-sm bg-muted px-1 font-mono text-sm` にする。色分け（シンタックスハイライト）はしない。色の数が増え、ライトとダークの両方でコントラストを確かめる色が要るためである。

コードブロックは、上の帯に言語の名前（なければ「コード」）と「コピーする」のボタンを置き、その下に `pre` を置く。

- 長い行は折り返さず、コードの枠の中だけを横にスクロールする。枠には `tabIndex={0}`、`role="region"`、「コード（ts）」の形の `aria-label` を付け、キーボードでもスクロールできるようにする
- 「コピーする」のボタンは、マウスを乗せたときだけでなく、いつも出す（[interaction/states.md](../interaction/states.md) の INTERACTION-007）。ボタンの名前は「コード（ts）をコピーする」の形にし、どのコードかが分かるようにする
- コピーの結果（「コピーしました」「コピーできませんでした。コードを選んでコピーしてください。」）は、ボタンの文言を替えずに、ボタンの横の `role="status"` の領域で伝え、2秒後に消す。ボタンの幅を変えないためである
- 生成の途中で閉じていないコードブロックは、そこから末尾までをコードとして描く

## アップロード中の送信

添付したファイルのアップロード中は、送信しない（COMPONENTS-108）。送信のボタンとEnterキーは押せるままにし、押したときは送らずに、入力欄のすぐ上（`Composer` の `notice`）に「アップロードが終わってから送信してください。」と出す。入力した文は消さない。添付できなかったファイルがあるときも同じく送らず、「添付できなかったファイルを外してから送信してください。」と出す。

知らせは、アップロードが終わったとき、添付を外したとき、入力を変えたときに消す。知らせを入れる `aria-live` の領域は、知らせがないときも置いたままにする。

送信中のメッセージは、吹き出しの下に「送信中」とスピナーを出す。送信できなかったときは、文を消さずに吹き出しを残し、その下にエラーの文と「再送する」のボタンを出す（[interaction/result.md](../interaction/result.md)）。

## 禁止事項

### 増え続けるメッセージの並びを role="log" にしない

決まり：`COMPONENTS-105`、検査：`review`

メッセージの並び（`<ol aria-label="メッセージ">`）に、`role="log"` を付けない。`role="log"` は、付けた要素の全体を読み上げの領域（`aria-live="polite"`）にするので、並びの中のどの変化も読み上げられる。送ったばかりの自分のメッセージが読み返され、「生成を止めました」のような状態の書き換えも、決めた時機とは別にもう一度読まれる。並びは読み上げの領域の外に置き、読ませる文は、見えない別の領域へ時機を決めて入れる。

返答の途中の文を読み上げさせない決まりは、[reply-loader.md](./reply-loader.md#生成の途中の文を読み上げさせない) の COMPONENTS-067 に書く。並びを `aria-live` の領域にしたときも、COMPONENTS-067 に当たる。

```tsx
// NG：返答が増えるたびに読み上げる
<ol role="log" aria-label="メッセージ">{messages}</ol>

// OK：並びは読み上げの領域にせず、全文は終わったときに1回だけ読ませる
<ol aria-label="メッセージ">{messages}</ol>
<ReplyLoader pending={waitingForReply} />
<div aria-live="polite" className="sr-only">{announcement}</div>
```

### 生成を止めたときに、途中の返答を消さない

決まり：`COMPONENTS-106`、検査：`review`

「生成を止める」を押したときに、それまでに出た返答の文を消さない。途中まででも読んで使える内容を失い、止めたのか失敗したのかも分からない。文を残し、下に「生成を止めました」と書いて、全文と「生成を止めました」を1回だけ読み上げる。

```tsx
// NG：止めたら返答を消す
const stop = () => setMessages(messages => messages.slice(0, -1));

// OK：文を残し、止めたことを書く
const stop = () => {
  setMessages(messages => setReply(messages, last.id, { status: "stopped" }));
  setAnnouncement(`${toPlainText(last.text)}\n生成を止めました`);
};
```

### コードを本文の書体で書かない

決まり：`COMPONENTS-107`、検査：`review`

返答の中のコードを、本文の書体で書かない。字の幅がそろわず、字下げや桁の位置が崩れて、写したときに読み違える。インラインコードもコードブロックも `font-mono` で書く。

```tsx
// NG
<pre className="text-sm">{code}</pre>

// OK
<pre className="font-mono text-sm">{code}</pre>
```

### アップロード中に送信しない

決まり：`COMPONENTS-108`、検査：`review`

添付したファイルのアップロード中に、メッセージを送らない。アップロードの終わっていないファイルが、返答を作るときに読めない。送信のボタンを押せなくもしない。押したときは送らずに、入力欄のすぐ上に、終わるまで待つように書く。入力した文は消さない。

```tsx
// NG：アップロード中も送る
const submit = (value: string) => onSend(value, attachments.map(a => a.name));

// OK：送らずに、待つように知らせる
const submit = (value: string) => {
  if (attachments.some(a => a.uploading)) {
    setNotice("アップロードが終わってから送信してください。");
    return;
  }
  onSend(value, attachments.map(a => a.name));
};
```

### 送った人を、吹き出しの位置と色だけで示さない

決まり：`COMPONENTS-109`、検査：`review`

自分のメッセージか返答かを、吹き出しの位置と色だけで示さない。読み上げでは位置も色も伝わらず、どこからが次のメッセージかも分からない。メッセージごとに、見えない見出しで送った人を書く。

```tsx
// NG
<li className="ml-auto"><div className="bg-secondary">{text}</div></li>

// OK
<li className="ml-auto">
  <h2 className="sr-only">あなた</h2>
  <div className="bg-secondary">{text}</div>
</li>
```

### 複数のエージェントの返答を、送った人の名前なしで並べない

決まり：`COMPONENTS-127`、検査：`review`

1つの会話に複数のエージェントがいるのに、返答の見出しを見えない「返答」だけにしない。どのエージェントの返答かが、目で見ても読み上げでも分からない。返答ごとに、アバターとエージェントの名前の見える見出しを置く。

```tsx
// NG
<li>
  <h2 className="sr-only">返答</h2>
  <div className="bg-card">{text}</div>
</li>

// OK
<li>
  <h2 className="flex items-center gap-2 text-sm font-medium leading-tight">
    <Avatar name="ライター" size="sm" decorative />
    ライター
  </h2>
  <div className="bg-card">{text}</div>
</li>
```
