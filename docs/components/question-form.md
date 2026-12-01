# 質問フォーム

アンケートのような、決まった質問に答えてもらうフォームは、`QuestionForm` で置く。全部の質問を1画面に並べ、まとめて答えて、1つの送信のボタンで送る形だけにする。1問ずつ画面を替える形は作らない（COMPONENTS-079）。全体の量が見え、前の答えを見直しながら答えられるためである。

質問は、まとまり（`sections`）ごとに [フォームのまとまり](./form-section.md)（`FormSection`）で見出しを付けて区切る。質問の種類は3つにする。

| 種類（`type`） | 描く部品 | 必須のとき |
| --- | --- | --- |
| `single`：選択肢から1つ選ぶ | [ラジオボタン](./radio.md)（`RadioGroup`、`Radio`） | 1つ選ぶまで送れない |
| `multiple`：選択肢から0個以上選ぶ | `<fieldset>` と `<legend>` の中に [チェックボックス](./checkbox.md)（`Checkbox`）を並べる | 1つ以上選ぶまで送れない |
| `text`：自由に書く | [ラベル、エラー、補足の説明](./field.md)（`Field`）と [複数行の入力欄](./textarea.md)（`Textarea`） | 空白だけでは送れない |

## 質問をデータで渡す

質問は、種類、質問の文、選択肢、必須を、配列で `QuestionForm` に渡す。使う側が `FormSection` の中に `Field` を並べる形にはしない。

- 質問フォームの決まりの多くは、値を見て動くものである。未回答の必須の質問のエラー、2つ以上のエラーのまとめ（質問の文とエラーを組にしたリンク）、画面の並びで最初のエラーへのフォーカス、送信中の2回目の受け付けは、どれも全部の質問の値と文を知っていないと作れない。使う側が `Field` を並べる形では、これらを画面ごとに書くことになり、`FormSection` を直に使うのと変わらない
- 質問の種類は3つで、どれも「文、選択肢、必須」で決まる。データで足りる
- アンケートの質問は、サーバーやファイルで決めることが多く、そのまま渡せる

メールアドレスや日付のような、選択肢と自由記述のほかの入力欄が要るフォームは、`QuestionForm` を使わず、`FormSection` と `Field` で組む（[form/long-forms.md](../form/long-forms.md) の「見出しで区切る」）。

## 持つものと、使う側が持つもの

| `QuestionForm` が持つ | 使う側が持つ |
| --- | --- |
| 答えの値 | 質問の一覧（`sections`） |
| 必須の確かめ。離れたときと送信したときに確かめ、エラーの出ている質問だけ答えを変えたときにも確かめ直す（[form/validation-timing.md](../form/validation-timing.md)、[form/clearing-errors.md](../form/clearing-errors.md)） | 答えを送る処理（`onSubmit`）と、サーバーで見つかったエラー |
| 送信したときのエラー。最初のエラーの質問へフォーカスを移し、2つ以上ならフォームの先頭にまとめを出す（[form/submit-errors.md](../form/submit-errors.md)） | 送れたときの結果の伝え方（トースト、画面の移動。[form/submitting.md](../form/submitting.md)） |
| 送信中（`Button` の `pending`）と、送信中の2回目の受け付け（FORM-011） | |
| 送信の失敗のバナー（「回答を送信できませんでした。時間をおいてもう一度送信してください。」）。入力は消さない | |

- 必須の質問の示し方は、[components.md](../components.md#操作と入力) の「操作と入力」の必須の項目に従う（すべての質問が必須のときも同じ）。どちらのときも、入力欄には `required`（自由記述は `aria-required`）を付け、読み上げで必須が伝わるようにする
- 未回答のエラーは、操作に合わせて「回答を入力してください。」「選択肢を1つ選択してください。」「選択肢を1つ以上選択してください。」と書く（[writing/error-and-empty.md](../writing/error-and-empty.md) の「エラーと空の状態」）
- 選択肢の質問から離れたかは、質問の全体（グループ）から外へフォーカスが移ったかで決める。グループの中の選択肢どうしの移動では確かめない
- エラーのまとめのリンクと、送信したときのフォーカスは、選択肢の質問なら最初の選択肢へ、自由記述なら入力欄へ移す
- 複数選ぶ質問の答えは、選んだ順ではなく、選択肢の順に並べて渡す
- `form` には `noValidate` を付け、ブラウザの入力の検査の吹き出しを出さない

| props | 値 | 決まり |
| --- | --- | --- |
| `sections` | `{ title, questions }` の配列 | まとまりの見出しと、その中の質問。まとまりごとに `FormSection` で描く |
| `questions[].id` | 文字列 | 答えのキー。フォームの中で重ならない値にする |
| `questions[].type` | `single`、`multiple`、`text` | 質問の種類 |
| `questions[].label` | 文字列 | 質問の文。読み上げでは、入力欄やグループの名前になる。「質問1」のような番号だけにしない |
| `questions[].options` | `{ value, label }` の配列 | 選択肢。`single` と `multiple` だけに渡す。`single` は5個まで（COMPONENTS-080） |
| `questions[].required` | `true`、`false` | 答えないと送れない質問。省いたときは `false` |
| `onSubmit` | `(answers) => Promise<QuestionErrors \| void>` | 必須の確かめを通ったときに、質問の `id` ごとの答え（`single` と `text` は文字列、`multiple` は `value` の配列）で呼ぶ。終わるまで送信中にする。サーバーで見つかった、質問に結び付けられるエラーは、質問の `id` ごとのエラーを返す。通信やサーバーの失敗は、例外で知らせる |
| `submitLabel` | 文字列 | 送信のボタンの文言。押すと何が起きるかを書く（「回答を送信する」） |
| `pendingLabel` | 文字列 | 送信中の文言。省いたときは「送信中」 |
| `level` | `2`、`3` | まとまりの見出しの階層。省いたときは `2`。ダイアログの中や `h2` の節の中に置くなら `3` にする（COMPONENTS-047） |
| `className` | 余白と幅のクラス | 外側の配置だけに使う |

```tsx
const sections: QuestionSection[] = [
  {
    title: "使い方",
    questions: [
      {
        id: "frequency",
        type: "single",
        label: "ドキュメントの管理画面を、どのくらいの頻度で使いますか",
        required: true,
        options: [
          { value: "daily", label: "毎日" },
          { value: "weekly", label: "週に数回" },
        ],
      },
      {
        id: "features",
        type: "multiple",
        label: "よく使う機能を、すべて選択してください",
        options: [
          { value: "share", label: "共有" },
          { value: "search", label: "検索" },
        ],
      },
    ],
  },
  {
    title: "ご意見",
    questions: [{ id: "improve", type: "text", label: "改善してほしいことを書いてください" }],
  },
];

<QuestionForm
  sections={sections}
  submitLabel="回答を送信する"
  onSubmit={async answers => {
    await sendAnswers(answers);
    toast("回答を送信しました。");
  }}
/>
```

## 禁止事項

### 質問を1問ずつの画面に分けない

決まり：`COMPONENTS-079`、検査：`review`

質問フォームを、1問ずつ画面を替えて「次へ」で進む形にしない。`QuestionForm` を1問ずつ描き替えて使うことも含む。あと何問あるかと、前の答えが見えなくなり、前の答えを直すには戻り続けることになる。全部の質問を1画面に並べ、まとまりの見出しで区切る。前の答えで後の質問が変わる流れは、質問フォームではなく、手順に分けたフォーム（[手順の表示](./form-steps.md)の `FormSteps`）で作る。

```tsx
// NG：1問ずつ描き替える
<QuestionForm sections={[{ title: `質問${index + 1}/${all.length}`, questions: [all[index]] }]} submitLabel="次へ" onSubmit={next} />

// OK：全部の質問を1画面に並べる
<QuestionForm sections={sections} submitLabel="回答を送信する" onSubmit={send} />
```

### 1つ選ぶ質問に、6個以上の選択肢を並べない

決まり：`COMPONENTS-080`、検査：`review`

`single` の質問に、6個以上の選択肢を渡さない。ラジオボタンが縦に長く並び、見比べて選べず、質問フォームの全体の量も見えにくくなる（[components/choosing.md](./choosing.md#選ぶ部品の使い分け) の「選ぶ部品の使い分け」）。選択肢を5個までに絞るか、質問を分ける。部品は、6個以上を渡すと、開発時に1回だけ `console.warn` で知らせる。

```tsx
// NG
{ id: "department", type: "single", label: "所属する部署を選択してください", options: allDepartments /* 12個 */ }

// OK：5個までに絞り、当てはまらないときは自由記述で聞く
{ id: "role", type: "single", label: "主な仕事を選択してください", options: [/* 5個まで */] },
{ id: "role-other", type: "text", label: "当てはまらないときは、主な仕事を書いてください" }
```
