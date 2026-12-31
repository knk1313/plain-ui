# 使用方法

このドキュメントでは、Plain UIを導入して使う手順を説明する。

## 導入

Plain UIは、npmのパッケージとして入れる。書体のNoto Sans JPと、アイコンのLucideも、依存パッケージとして一緒に入る。Tailwind CSSはv4が必要で、使う側のプロジェクトに入れる（pnpmでは、入っていなければ自動で入る）。

```bash
pnpm add @knk1313/plain-ui
```

### スタイル

CSSで、Tailwind CSSのあとに `tokens.css` を読み込む。色のトークンのクラス（`bg-card`、`text-danger-text` など）が使えるようになり、`font-sans` もNoto Sans JPになる。`font-mono` は、Tailwindの既定のまま使う。

```css
@import "tailwindcss";
@import "@knk1313/plain-ui/tokens.css";
```

### アイコン

アイコンは、`@knk1313/plain-ui/icons` から読み込む。Reactのコンポーネントなので、Reactを使うプロジェクトで使える。

```tsx
import { FolderIcon } from "@knk1313/plain-ui/icons";

<FolderIcon className="size-4 text-icon" aria-hidden="true" />
```

### コンポーネント

コンポーネントは、`@knk1313/plain-ui/components` から読み込む。部品のクラスのCSSは、`tokens.css` を読み込めば生成されるので、`@source` を書き足さなくてよい。

```tsx
import { Badge, Button } from "@knk1313/plain-ui/components";

<Button variant="primary">保存する</Button>
<Badge variant="inactive">下書き</Badge>
```

見た目は、`variant` と `size` のpropsで選ぶ。`className` には、`mt-4` や `w-full` のような外側の配置だけを渡す。propsの決まりは [components.md](./components.md) に書く。

使わない部品は、使う側のバンドラーが本番用のビルドで取り除く。`package.json` の `sideEffects` で、CSS のほかには読み込むだけで働くファイルがないと示している。

### トークンの値（Web以外の画面）

React Nativeのような、CSSを読めない画面では、トークンの値だけを `@knk1313/plain-ui/tokens.values.json` から読み込む。部品とアイコンはWeb（React DOMとTailwind CSS）専用なので、Web以外の画面では作り直し、値だけをそろえる。

```tsx
import tokens from "@knk1313/plain-ui/tokens.values.json";
import { Text, View, useColorScheme } from "react-native";

function Card() {
  const mode = useColorScheme() === "dark" ? "dark" : "light";
  // アクセントを選ぶときは、color の上に accent の色を重ねる
  const color = { ...tokens.color[mode], ...tokens.accent.blue[mode] };
  return (
    <View style={{ backgroundColor: color.card, borderColor: color.border, borderWidth: 1 }}>
      <Text style={{ color: color["card-foreground"] }}>保存しました</Text>
    </View>
  );
}
```

| キー | 中身 |
| --- | --- |
| `color.light`、`color.dark` | `tokens.css` と同じ名前（`card-foreground` など）の色。値は `#rrggbb` の16進 |
| `accent.<色>.light`、`accent.<色>.dark` | アクセントで切り替わる `primary` と `ring` の色。`mono` は白黒で、`color` の値と同じ。アクセントを選ぶときは、`color` の上に重ねる |
| `font` | `sansFamily` は書体の名前、`sans` はCSSの書体の並び。React Nativeでは、Noto Sans JPを読み込むときに付けた名前を使う |
| `meta` | モード、既定のモードと既定のアクセント |

アクセントの段（50〜950）は、`tokens.css` と同じく出さない。段を直接使わず、`color` と `accent` のトークンから選ぶ（[color/foundation.md](./color/foundation.md)）。

色の使い分け（どの面の上にどの文字を置くか）は、Webと同じく [color.md](./color.md) に従う。値は `tokens/tokens.json` から生成するので、Plain UIの版を上げれば、色もWebとそろう。

フックを使う部品（`Button` など）には `"use client"` が付いているので、Next.jsのApp Routerでも、そのまま読み込める。

## ダークモード

ダークモードは、OSの設定に従って切り替わる。ルート要素に `data-theme="light"` または `data-theme="dark"` を付けると、OSの設定より優先される。

```html
<html data-theme="dark">
```

## アクセントの色

既定では、主要なボタン（`primary`）もフォーカスリング（`ring`）も白黒になる。ルート要素に `data-accent` を付けると、この2つだけが選んだ色になる。ほかの色は白黒のまま変わらない。

```html
<html data-accent="blue">
```

| 値 | 色 |
| --- | --- |
| 付けない、または `mono` | 白黒（既定） |
| `blue` | ブルー |
| `purple` | パープル |
| `green` | グリーン |
| `red` | レッド |
| `orange` | オレンジ |

ダークモードの `data-theme` と一緒に付けられる。アクセントの色も、モードに合わせて切り替わる。

```html
<html data-theme="dark" data-accent="purple">
```

部品のクラスは変えなくてよい。`bg-primary` や `ring-ring` が、選んだ色になる。どの色の値を使うかは、[color/foundation.md](./color/foundation.md#アクセント) の「アクセント」に書く。

## 使う側のコードを検査する

Plain UIの決まりのうち、コードの書き方で守れているかが分かるものは、パッケージに入っているリント（`plain-ui-lint`）で調べられる。生のカラーパレットの色、段階の外の余白、ほかのアイコンのセットの読み込みなどを、決まりの名前と、ドキュメントの場所を付けて出す。

```bash
pnpm exec plain-ui-lint src
```

- フォルダ（`src`）は、画面を描くコードのある場所にする。複数を並べられる（`plain-ui-lint src app`）。省くと、コマンドを実行したフォルダの中をすべて調べる
- `.tsx`、`.ts`、`.jsx`、`.js`、`.css`、`.html` を調べる。`node_modules`、`dist`、`build`、`out`、`coverage`、`.` で始まるフォルダ、テスト（`*.test.*`、`*.spec.*`）、設定のファイル（`*.config.*`）は調べない
- コマンドを実行したフォルダの `package.json` も読み、ほかのアイコンのセットやグラフのライブラリのように、入れない決まりのある依存パッケージを調べる
- 問題があれば一覧を出し、終了コード1で終える。CIで動かすときは、型の検査やテストと同じように、スクリプトに足す

決まりの例外は、その行か、すぐ上の行に、理由を付けて書く。理由のない例外と、何も止めていない例外も、リントが落とす。

```tsx
// lint-ignore COLOR-001 会社のロゴの色は、決まった色で描く
```

リントで調べられるのは、決まりの一部である。検査が `review` の決まり（[rules.md](./rules.md#検査の種類)）は、ドキュメントを読んで確かめる。

## AIのエージェントに決まりを渡す

Plain UIの決まりのドキュメントは、パッケージに入っている。入れると、`node_modules/@knk1313/plain-ui/docs/` にファイルとして置かれる。使う側のプロジェクトでAIのエージェントに画面を作らせるときは、エージェントが読む設定のファイルに、このドキュメントの場所と守ることを書く。

ドキュメントは、URLではなく `node_modules` の中を指す。入れた版の部品と同じ版の決まりを読めるためである。URLの先の決まりは、入れた版より新しいことがあり、部品と食い違う。

### 文例

使う側の `CLAUDE.md` や `AGENTS.md` に、次の文例を貼る。確かめるコマンドは、使う側のプロジェクトのものに書き換える。

```md
## Plain UI

画面は、Plain UI（`@knk1313/plain-ui`）の決まりに従って作る。決まりのドキュメントは `node_modules/@knk1313/plain-ui/docs/` にある。

### 画面を作る前に読む

- `design.md`：原則と、ドキュメントの一覧
- `components.md`：部品の一覧と使い分け、共通のprops。使う部品の決まりは `components/<部品>.md` にある
- 作る画面に関わるドキュメント（色は `color.md`、余白は `spacing.md`、画面の骨格は `layout.md`、画面に出す日本語は `writing.md`）

### 守ること

- 部品は `@knk1313/plain-ui/components` から、アイコンは `@knk1313/plain-ui/icons` から読み込む
- 部品の見た目は `variant` と `size` のpropsで選ぶ。`className` には、外側の配置だけを渡す
- 色は、トークンのクラス（`bg-card`、`text-danger-text` など）だけを使う。`gray-200` のようなTailwindの生カラーパレットや、`dark:` のクラスを書かない
- 各ドキュメントの「禁止事項」に書かれた作り方をしない
- Plain UIの版を上げる前に、`versioning.md` の「版ごとの移行」を読む
- `node_modules` の中のドキュメントを書き換えない。決まりに合わない作り方が要るときは、作る前に人間に確かめる

### 確かめること

- `pnpm exec plain-ui-lint src` を実行し、出た決まりの名前のドキュメントを読んで直す。例外が要るときは、理由を付けた `// lint-ignore <決まりの名前> <理由>` を書く前に人間に確かめる
- `<型の検査のコマンド>` と `<テストのコマンド>` を実行し、結果を返答に書く
- 画面を開き、ライトとダーク、狭い幅での見え方を確かめる。`a11y.md` の「確かめ方」に沿って、キーボードでも操作する
```

Claude Codeと、Codexのような `AGENTS.md` を読むエージェントを両方使うときは、文例を `AGENTS.md` に書き、`CLAUDE.md` から `@AGENTS.md` で取り込むと、1か所で管理できる。エージェントごとの書き方は、公式のドキュメントを見る。

- Claude Code：[`CLAUDE.md` の書き方と読み込まれ方](https://code.claude.com/docs/en/memory)
- Codex：[`AGENTS.md` の書き方と読み込まれ方](https://learn.chatgpt.com/docs/agent-configuration/agents-md)

### 作業の記録

使う側のプロジェクトでも、決まりや部品を変えた理由を残すときは、[log.md](./log.md) の決まりで記録する。文例の「守ること」に、次の1行を足す。

```md
- 決まりや部品を変えたときは、`node_modules/@knk1313/plain-ui/docs/log.md` の決まりで、このリポジトリの `LOG.md` に記録する
```

記録は使う側のリポジトリに置く（`node_modules` の中は、入れ直すと消える）。
