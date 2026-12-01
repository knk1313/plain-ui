# ラジオボタン

ラジオボタンは、`RadioGroup` の中に `Radio` を並べて置く。`RadioGroup` は `<fieldset>` と `<legend>` でグループに名前を付け、`name` と選択を子の `Radio` に配る。`Radio` はネイティブの `<input type="radio">` を使い、丸と文言を `label` で包んで、行の全体を押せる範囲（高さ44px以上）にする。矢印キーでの移動はブラウザに任せる。

| 部品 | props | 値 | 決まり |
| --- | --- | --- | --- |
| `RadioGroup` | `legend` | 文字列 | グループの名前。読み上げで、何の選択かが伝わる |
| `RadioGroup` | `name` | 文字列 | 送信するときの名前。子の `Radio` に配る |
| `RadioGroup` | `value`、`onChange` | 文字列、`(value: string) => void` | 選択を使う側で持つときに渡す。`Radio` を選ぶと、その `value` で `onChange` を呼ぶ |
| `RadioGroup` | `defaultValue` | 文字列 | 選択を使う側で持たないときの、初めの選択 |
| `RadioGroup` | `required` | `true`、`false` | `legend` の後ろに「（必須）」と書き、`Radio` に `required` を付ける |
| `RadioGroup` | `error` | 文字列 | どう直せばよいかを書いたエラー。渡している間だけ、グループの下に出し、`aria-describedby` から指して、`Radio` に `aria-invalid` を付ける。ないときは省く。エラーの読み上げの領域（`FieldError`）は、エラーがないときも空のまま置いておく（`Field` と同じ。[field.md](./field.md)） |
| `RadioGroup` | `disabled` | `true`、`false` | すべての `Radio` を押せなくする（`<fieldset disabled>`） |
| `Radio` | `value` | 文字列 | 送信する値。グループの中で重ならない値にする |
| `Radio` | `disabled` | `true`、`false` | その選択肢だけを押せなくする |
| `RadioGroup`、`Radio` | `className` | 余白と幅のクラス | 外側の配置だけに使う。`Radio` では、丸と文言を包む `label` に付く |

```tsx
<RadioGroup legend="共有の範囲" name="visibility" value={visibility} onChange={setVisibility} required error={error}>
  <Radio value="private">自分だけ</Radio>
  <Radio value="team">チームのメンバー</Radio>
  <Radio value="public">リンクを知っている全員</Radio>
</RadioGroup>
```
