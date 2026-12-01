# カラーピッカー

アクセントの色を選ぶ設定に使う。`ColorPicker` で置く。トークンにあるアクセントの色（[color/foundation.md](../color/foundation.md) の「アクセント」の、白黒、ブルー、パープル、グリーン、レッド、オレンジ）を、丸の見本で並べ、1つを選ぶ。自由な色は選ばせない。トークンにない色を選べると、コントラストの比を確かめていない色がボタンとフォーカスの輪に使われるためである。

見本の丸は、その色を選んだときの `primary` の色で塗る。丸の下には、色の名前を書く。選んだ色は、丸の外の輪と丸の中の印、名前の文字の色で示し、色だけに頼らない。横に並ぶので、選んだ名前を太くしない（[interaction/states.md](../interaction/states.md) の INTERACTION-015）。

選んだ色をアプリに反映するのは、使う側の仕事である。`onChange` で受け取った値を保存し、ルート要素の `data-accent` に付ける（白黒なら属性を外すか、`mono` を付ける）。

| props | 値 | 決まり |
| --- | --- | --- |
| `legend` | 文字列 | 色の並びの名前（「アクセントの色」）。`<legend>` に書く |
| `value` | `AccentColor`（`mono`、`blue`、`purple`、`green`、`red`、`orange`） | 選択中の色 |
| `onChange` | `(value: AccentColor) => void` | 色を押したとき、矢印キーで移ったときに、選んだ色で呼ぶ |
| `name` | 文字列 | フォームで送るときの名前。省いたときは、部品が重ならない名前を付ける |
| `className` | 余白と幅のクラス | 外側の配置だけに使う |

選べる色と名前の並びは、`accentColors` として書き出す。

```tsx
const [accent, setAccent] = useState<AccentColor>(saved ?? "mono");

<ColorPicker
  legend="アクセントの色"
  value={accent}
  onChange={value => {
    setAccent(value);
    document.documentElement.dataset.accent = value;
  }}
/>
```

## カラーピッカーの作り方

ネイティブの `<input type="radio">` を `<fieldset>` と `<legend>` で囲んで作る。矢印キーでの移動と選択、Tab キーで止まるのが選択中の色だけになることは、ブラウザーに任せる。ラジオボタンは丸の上に重ねて見えなくし（`appearance-none`）、丸と名前を `<label>` で包む。押せる範囲は、丸の外側で44×44pxにする。

見本の丸には、その色の `data-accent` を付け、`bg-primary` で塗る。`tokens.css` は、ルートの中の要素に付けた `data-accent` の下でも、その色の `primary` と `ring` を出す（[color/foundation.md](../color/foundation.md) の「アクセント」）。丸の色を部品の中に書き写さないので、トークンの値を変えても、見本の色がずれない。

## 禁止事項

### アクセントの色を自由な色で選ばせない

決まり：`COMPONENTS-112`、検査：`review`

アクセントの色を、`<input type="color">` や、色の値を打つ入力欄で選ばせない。トークンにない色は、白い文字との比と、隣の面との比を確かめておらず、ボタンの文字やフォーカスの輪が読めなくなることがある。`ColorPicker` で、トークンにある色から選ばせる。

```tsx
// NG
<input type="color" value={accent} onChange={e => setAccent(e.target.value)} />

// OK
<ColorPicker legend="アクセントの色" value={accent} onChange={setAccent} />
```
