# スイッチ

押した時点で反映するオンとオフの切り替えは、`Switch` で置く。`<button role="switch" aria-checked>` で作り、フォームで送る入力にはしない。オンとオフは、溝の色だけでなく、つまみの位置と色でも示す。オンとオフで幅は変えない。

状態は使う側で持つ。保存した値を `checked` に渡し、`onChange` で設定を保存する。名前は、`Label` の `htmlFor` に `Switch` の `id` を渡して結ぶ。ラベルを押しても切り替わる。見えるラベルを置けないときは、`aria-label` を付ける。どちらもないときは、開発時に `console.warn` で1回だけ知らせる。

| props | 値 | 決まり |
| --- | --- | --- |
| `checked` | `true`、`false` | オンか |
| `onChange` | `(checked: boolean) => void` | 押したときに、切り替えた後の値で呼ぶ。`disabled` のときと、`onClick` で `preventDefault()` したときは呼ばない |
| `id` | 文字列 | `Label` の `htmlFor` と同じ値にする |
| `className` | 余白のクラス | 外側の配置だけに使う。幅と色は上書きしない |

見た目の溝は44×24pxで、押せる範囲は見えない領域で44×44pxに広げる。ラベルと横に並べる行は、`flex min-h-11 items-center` にして44pxの高さを取る。ラベルが折り返しても、スイッチをラベルの1行目に揃えるよう、スイッチはラベルと同じ文字の大きさと行間（`text-sm leading-tight`）の、1行の高さ（`h-lh`）の枠に入れ、その中で中央に置く（[layout/alignment.md](../layout/alignment.md) の「並びの揃え」）。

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

## 禁止事項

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
