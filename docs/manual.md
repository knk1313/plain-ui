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

## ダークモード

ダークモードは、OSの設定に従って切り替わる。ルート要素に `data-theme="light"` または `data-theme="dark"` を付けると、OSの設定より優先される。

```html
<html data-theme="dark">
```
