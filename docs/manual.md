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

状態を持つ部品（`Header`、`NavGroup`）には `"use client"` が付いているので、Next.jsのApp Routerでも、そのまま読み込める。

## ダークモード

ダークモードは、OSの設定に従って切り替わる。ルート要素に `data-theme="light"` または `data-theme="dark"` を付けると、OSの設定より優先される。

```html
<html data-theme="dark">
```
