# タイポグラフィ

このドキュメントでは、書体、文字の大きさ、行間、太さを決める。

## 書体

**独自の書体クラスは定義しない。** Tailwind標準の書体クラスを用途にマップして使う。

| 用途 | Tailwindクラス | 書体 |
| --- | --- | --- |
| 本文、見出し、標準UI | `font-sans` | Noto Sans JP |
| 人が目で照合する英数字の文字列 | `font-mono` | ui-monospace |

`font-sans` のNoto Sans JPは、npmのパッケージ（`@fontsource-variable/noto-sans-jp`）で読み込む。読み込みと `font-sans` への結び付けは `tokens.css` が行うので、使う側での設定は要らない。

`font-mono` は、APIキー、トークン、URL、ハッシュ、識別コードのように、人が目で照合する英数字の文字列だけに使う。0とO、1とlの読み違いを防ぐためにも使う。金額、ポイント、件数などの数値と、画面の上で照合しないIDには、`font-mono` を使わない。

## サイズ

| 用途 | 大きさ | 太さ | 行間 |
| --- | --- | --- | --- |
| ページ見出し（h1） | `text-2xl` | `font-semibold` | `leading-normal` |
| セクション見出し（h2） | `text-xl` | `font-semibold` | `leading-normal` |
| 小見出し（h3） | `text-lg` | `font-medium` | `leading-normal` |
| 読ませる文章（お知らせ、記事など）、フォームの値 | `text-base` | `font-normal` | `leading-relaxed` |
| 一覧や設定のように、情報の多い画面の説明文 | `text-sm` | `font-normal` | `leading-relaxed` |
| 補助的な文字、ラベル、キャプション | `text-sm` | `font-normal` | 文章は `leading-relaxed`、表のセルとラベルは `leading-tight` |
| 注釈、メタ情報 | `text-xs` | `font-normal` | 1行なら既定のまま |
| 主役の数値 | `text-4xl` | `font-bold` | `leading-none` |

迷ったら `text-sm` にする。一覧や設定のように情報の多い画面では、ラベル、表のセル、説明文の大半が `text-sm` に収まる。本文か補助かで迷ったときは、`text-sm text-muted-foreground` に寄せる。補助的な文字は、`text-sm` と `text-muted-foreground` を組で使う。

文字の大きさの下限は `text-xs`（12px）とする。12pxを使ってよいのは、注釈とメタ情報と、バッジの文字と、アバターの頭文字（下の例外）だけにする。本文と操作要素（ボタン、リンク、入力欄）は `text-sm`（14px）以上にする。押せるものと読ませるものを小さくしない。

入力欄（Input、Textarea、Selectなど）の中の文字は、画面の密度にかかわらず `text-base` にする。

ページ見出し（h1）は、1つの画面に1つだけにする。1つの画面で使う見出しの大きさは、2〜3段階までにする。

## 行間

| 用途 | Tailwindクラス | 値 |
| --- | --- | --- |
| 読ませる文章（説明文、本文、お知らせなど、複数行になるもの） | `leading-relaxed` | 1.625 |
| 見出し（`text-lg`〜`text-2xl`） | `leading-normal` | 1.5 |
| 表のセル、ラベル、3行までの補足 | `leading-tight` | 1.25 |
| 1行で収まるUI（ボタン、バッジ、タブ） | `leading-none`、または `text-*` の既定のまま | 1 |

1行は全角40字までにする。本文の親要素に `max-w-prose` を付ける。

段落の間は、文字の大きさにかかわらずM（16px）にする。余白の段階は [spacing.md](./spacing.md) で決める。

## 太さ

| 用途 | Tailwindクラス |
| --- | --- |
| 標準 | `font-normal` |
| 小見出し | `font-medium` |
| ページ見出し、セクション見出し | `font-semibold` |
| 主役の数値 | `font-bold` |

強調は太さで表し、色では強調しない。色は、状態を示すときだけに使う（[color.md](./color.md)）。

太さは `font-normal`、`font-medium`、`font-semibold` の3種類と、主役の数値に使う `font-bold` までにする。

## 揃え

文字は左揃えを基本にする。表の列は、中身の種類ごとに次のように揃える。

| 中身の種類 | 揃え方 | Tailwindクラス |
| --- | --- | --- |
| 文章、名称 | 左揃え | `text-left` |
| 数値、金額、数量 | 右揃え | `text-right` |
| 日付、ID、コード | 左揃え、または中央揃え | `text-left`、`text-center` |
| ステータス（バッジ）、アイコン | 中央揃え | `text-center` |

列の見出しも、その列の中身と同じ揃えにする。バッジの列なら、見出しも中央揃えにする。見出しと中身の揃えが違うと、どの見出しがどの列のものかを目で追いにくい。

右揃えにする数値には `tabular-nums` を付けて、桁の幅をそろえる。

中央揃えは、1行に収まる見出し、空の状態の案内、1行に収まる表のセルだけに使う。複数行になる文章を中央揃えにすると、行の頭がそろわず読みにくい。

## 禁止事項

### 文字の大きさを直接指定しない

決まり：`TYPOGRAPHY-001`、検査：`lint:typography`

`style` でpxを直接書いたり、`text-[15px]` のような任意値のクラスを使ったりしない。サイズの表のクラスから選ぶ。独自の `fontSize` トークンをTailwindの設定に足すこともしない。Tailwind標準のスケールで足りる。

```tsx
// NG
<p style={{ fontSize: "13px" }}>更新日：2026年11月24日</p>
<p className="text-[15px]">更新日：2026年11月24日</p>

// OK
<p className="text-xs text-muted-foreground">更新日：2026年11月24日</p>
```

### 字間を変えない

決まり：`TYPOGRAPHY-002`、検査：`lint:typography`

`tracking-*` で字間を詰めたり広げたりしない。字間は既定のまま使う。

```tsx
// NG
<h2 className="text-xl tracking-wide">共有中のドキュメント</h2>

// OK
<h2 className="text-xl">共有中のドキュメント</h2>
```

### 書体を直接指定しない

決まり：`TYPOGRAPHY-003`、検査：`lint:typography`

`font-family` を直接書かない。書体は `font-sans` か `font-mono` で選ぶ。

```tsx
// NG
<p style={{ fontFamily: "Hiragino Sans" }}>週次の定例の議事録</p>

// OK
<p className="font-sans">週次の定例の議事録</p>
```

### 数値に `font-mono` を使わない

決まり：`TYPOGRAPHY-004`、検査：`review`

金額、ポイント、件数、画面の上で照合しないIDには、`font-mono` を使わない。`font-sans` のまま使う。

```tsx
// NG
<td className="font-mono">12.8 MB</td>

// OK
<td>12.8 MB</td>
```

### 斜体にしない

決まり：`TYPOGRAPHY-005`、検査：`lint:typography`

日本語の書体には斜体がないため、`italic` を使わない。強調は太さで表す。

```tsx
// NG
<em className="italic">必ず確認してください</em>

// OK
<strong className="font-semibold">必ず確認してください</strong>
```

### 入力欄の文字を小さくしない

決まり：`TYPOGRAPHY-006`、検査：`lint:typography`

入力欄の中の文字に `text-sm` を使わない。画面の密度にかかわらず `text-base` にする。iPhoneのSafariは、16px未満の入力欄にフォーカスすると、画面を拡大してしまう。

```tsx
// NG
<input className="text-sm" />

// OK
<input className="text-base" />
```

### 本文と操作要素に `text-xs` を使わない

決まり：`TYPOGRAPHY-007`、検査：`review`

本文、ボタン、リンクに `text-xs` を使わない。`text-sm` 以上にする。

```tsx
// NG
<button className="text-xs">保存する</button>

// OK
<button className="text-sm">保存する</button>
```

例外として、バッジ（`Badge`）の文字には `text-xs` を使ってよい。バッジは「共有中」「下書き」のような状態を1〜2語で示すだけで、押せず、文章として読ませない。`Badge` は、文字を `text-xs` で描く（[components/badge.md](./components/badge.md)）。

同じく、アバターの頭文字（丸の中の1〜2文字）にも `text-xs` を使ってよい。頭文字は、文章として読ませる文字ではなく、人を示す記号に近い。読み上げでは名前の全体を伝えるので、小さくしても内容は欠けない。`Avatar` は、24pxの丸（`sm`）の頭文字を `text-xs` で描く。

```tsx
// OK：24pxのアバターの頭文字は、部品が text-xs で描く
<Avatar name="Taro Yamada" size="sm" />
```

### 表の外の大きさと太さを使わない

決まり：`TYPOGRAPHY-008`、検査：`lint:typography`

`text-5xl` 以上の大きな見出しや、`font-extrabold`、`font-black` を使わない。サイズと太さの表から選ぶ。

```tsx
// NG
<h1 className="text-6xl font-black">最近のドキュメント</h1>

// OK
<h1 className="text-2xl font-semibold">最近のドキュメント</h1>
```

### 英字の大文字の小見出しを付けない

決まり：`TYPOGRAPHY-009`、検査：`lint:typography`

見出しの上に、`uppercase tracking-widest text-xs` のような英字の大文字の小見出しを付けない。日本語の画面では意味が伝わらず、字間と大きさの決まりにも反する。

```tsx
// NG
<p className="text-xs uppercase tracking-widest">Recent</p>
<h2 className="text-xl font-semibold">主な機能</h2>

// OK
<h2 className="text-xl font-semibold">主な機能</h2>
```

### 複数行の文章を中央揃えにしない

決まり：`TYPOGRAPHY-010`、検査：`review`

説明の文やお知らせなど、複数行になる文章を `text-center` にしない。左揃えにする。

```tsx
// NG
<p className="text-center">ゴミ箱のドキュメントは、移動してから30日後に完全に削除されます。必要なドキュメントは、それまでに元の場所に戻してください。</p>

// OK
<p>ゴミ箱のドキュメントは、移動してから30日後に完全に削除されます。必要なドキュメントは、それまでに元の場所に戻してください。</p>
```
