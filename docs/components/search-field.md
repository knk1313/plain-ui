# 検索欄

一覧の検索の語は、`SearchField` で入力する。左に虫眼鏡のアイコンを、入力があるときだけ右に消すボタン（`CloseButton` の `sm`、名前は「検索語を消す」）を出す。消すボタンの見た目は入力欄の枠の内側に収め、押せる範囲だけを見えない領域で44pxに広げる。ブラウザーの既定の消すボタンは隠す。見た目は `Input` とそろえる。

`SearchField` は `<form role="search">` で囲み、ページの中で検索の場所として見つけられるようにする。Enter キーでのフォームの送信は部品が止めるので、`onSubmit` は書かなくてよい。

部品は、入力中の語を中に持ち、確定した語だけを `onChange` で知らせる。既定では、入力が止まってから約0.3秒待って知らせる。結果を出すのに時間がかかる一覧では、`searchOn="enter"` にして Enter キーで知らせる。どちらの形でも、Enter キーを押すとすぐに知らせ、消すボタンと Esc キーで消すとすぐに空の語で知らせる。かな漢字の変換中は知らせない。

URLとの結び付けは、使う側で行う（[list/paging.md](../list/paging.md#一覧の状態とurl) の「一覧の状態とURL」）。`value` にはURLのクエリ（`q`）から読んだ値を渡し、`onChange` でクエリを書き換える。入力のたびに履歴が増えないように、URLは置き換える（`replace`）。語を変えたときは、`page` をクエリから外す。

| props | 値 | 決まり |
| --- | --- | --- |
| `value` | 文字列 | 確定した検索の語。URLのクエリから読んだ値を渡す。戻るボタンなどで外から変わったときは、入力欄もその値にそろえる |
| `onChange` | `(value: string) => void` | 語が確定したときに呼ぶ。確定した語と同じなら呼ばない |
| `searchOn` | `input`、`enter` | 知らせる時機。省いたときは `input`（入力のたびに待って知らせる） |
| `delay` | ミリ秒の数値 | `searchOn` が `input` のときに、入力が止まってから知らせるまでの時間。省いたときは `300` |
| `aria-label`、`aria-labelledby` | 文字列 | 検索欄の名前。見える見出しやラベルがなければ `aria-label` を付ける。名前がないと、開発時に `console.warn` で1回だけ知らせる |
| `className` | 余白と幅のクラス | 外側の配置だけに使う |

`placeholder`、`name`、`disabled` のような `input` の標準の属性は、そのまま受け取る。プレースホルダは、名前の代わりにしない（[入力欄をプレースホルダだけにしない](./field.md#入力欄をプレースホルダだけにしない)）。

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
