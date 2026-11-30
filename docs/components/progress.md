# プログレス

ファイルのアップロードや書き出しのような、時間のかかる処理の進み具合を、棒で示す。`Progress` で置く。ネイティブの `<progress>` で作り、済んだ量と全体の量は、読み上げにもそのまま伝わる（`role="progressbar"`）。棒の溝は `bg-muted`、済んだ量は `bg-primary` で描き、角は `rounded-full` にする。

棒には、何の進み具合かを示す名前を付ける。棒の上に `<Label htmlFor>` を置くか、ラベルを置けない場所では `aria-label` を付ける。名前のない棒を描くと、開発時に `console.warn` で1回だけ知らせる。

`value` を省くと、値なしの見た目になる。値なしは、全体の量がまだ分からない間（アップロードの準備中など）だけに使い、量が分かったら同じ棒に値を渡す。値なしの棒は、済んだ量の色を端の消えたぼかしで描き、明滅させる。動きを減らす設定にしている利用者には、明滅させず、ぼかしだけを見せる（[インタラクション](../interaction/motion.md)の動き）。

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
