# モデルと推論強度

使うモデルと推論強度（Reasoning Effort）の選択は、`ModelEffort` で置く。推論強度は、モデルが答える前にどれだけ深く考えるかの設定である。

開くボタンの名前に、いまの選択を書く（「Claude Opus・高」）。押すと [Popover](./popover.md) が開き、中に「モデル」と「推論強度」の2つの選択（[Radio](./radio.md)）を縦に並べる。モデルは、提供元（`provider`）ごとに見出しを付けてまとめる。提供元を省いたモデルは、見出しなしで先頭に置く。選んでも閉じない。モデルを選んだ後に、続けて推論強度を選べるようにするためである。閉じるのは、Escキーと外を押したときである（[ポップオーバー](./popover.md)の決まり）。

選べる推論強度はモデルごとに違う。推論強度の欄には、いま選んでいるモデルが持つ推論強度（`efforts`）だけを並べる。モデルを替えたときは、いまの推論強度がそのモデルにもあれば残し、なければそのモデルの既定（`defaultEffort`、省けば先頭）に替える。推論強度を持たないモデルに替えたときは、推論強度を外し（`onEffortChange(undefined)`）、欄の代わりに「このモデルでは、推論強度を選べません。」と書く。

モデルの一覧と推論強度は、使う側のデータで渡す。特定のサービスやモデルの名前は、部品に持たない。

| props | 値 | 決まり |
| --- | --- | --- |
| `models` | `ModelOption` の配列 | 選べるモデル。並べた順に出す。`value`、`label` が必須で、`provider`（提供元。同じ値のモデルを1つの見出しにまとめる）、`description`、`efforts`、`defaultEffort`、`disabled` は省ける |
| `model` | 文字列 | いま使っているモデルの `value`。未設定のときは省き、開くボタンに「モデルを選ぶ」と書く |
| `onModelChange` | `(model: string) => void` | モデルを選んだときに呼ぶ |
| `effort` | 文字列 | いまの推論強度の `value`。選べないモデルのときと未設定のときは省く |
| `onEffortChange` | `(effort: string \| undefined) => void` | 推論強度を選んだとき、またはモデルを替えて推論強度が替わったときに呼ぶ。選べなくなったときは `undefined` |
| `loading` | `true`、`false` | 一覧を読み込んでいる間は `true`。開くボタンを「モデルを読み込み中」の処理中にする |
| `disabled` | `true`、`false` | 押せなくする。いまの選択は、開くボタンの名前に残す。押せない理由は、近くに書いて `aria-describedby` で結ぶ |
| `className` | 余白と幅のクラス | 外側の配置だけに使う。開くボタンに付く |

`models` が0件のときは、「選べるモデルがありません」の押せないボタンにする。読み込みの失敗は、部品の外で、近くに知らせて伝える（`PromptBox` の `notice`）。モデルごとの `disabled` は、利用上限などで選べないときに使い、理由を `description` に書く。

```tsx
const models = [
  { value: "claude-opus", label: "Claude Opus", provider: "Claude", efforts: levels, defaultEffort: "high" },
  { value: "codex-max", label: "Codex Max", provider: "Codex", efforts: levels },
  { value: "qwen-coder", label: "Qwen3 Coder", provider: "Qwen" },
];

<ModelEffort models={models} model={model} onModelChange={setModel} effort={effort} onEffortChange={setEffort} />
```

## モデルと推論強度の作り方

`Popover` と `RadioGroup` の組み合わせで作り、新しい操作の形は作らない。[コンポーザーパネル](./composer-panel.md)の COMPONENTS-070 のとおり、選んだ1つを残して見せる選択に、`Menu` や `ComposerPanel` は使わない。
