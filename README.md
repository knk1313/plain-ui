# Plain UI

> [!IMPORTANT]
> まずは個人利用を目的に開発し、その後、配布するかどうかを検討する。

Plain UIは、デザイン、デザイントークン、デザインルールと、それらを守れているかを検査するlintを配布するためのリポジトリである。

## 導入

```bash
pnpm add @knk1313/plain-ui
```

```css
@import "tailwindcss";
@import "@knk1313/plain-ui/tokens.css";
```

```tsx
import { FolderIcon } from "@knk1313/plain-ui/icons";
```

`tokens.css` で色と書体が、`icons` でアイコン（Lucide）が使えるようになる。アイコンにはReactが要る。詳しくは [docs/manual.md](./docs/manual.md) に書く。

## 中身

| 場所 | 内容 |
| --- | --- |
| [docs/design.md](./docs/design.md) | デザインの原則と、ドキュメントの一覧 |
| [docs/manual.md](./docs/manual.md) | 導入と使用方法 |
| [docs/color.md](./docs/color.md) | カラートークン |
| [tokens/](./tokens/) | デザイントークン |
| [icons/](./icons/) | アイコンの読み込み口（Lucide） |
| [scripts/](./scripts/) | トークンの検査と、`tokens.css` の生成のスクリプト |

## コマンド

| コマンド | 用途 |
| --- | --- |
| `pnpm build:tokens` | `tokens/tokens.json` を検査してから、`tokens/tokens.css` を生成する |
| `pnpm check:tokens` | `tokens/tokens.json` を検査し、`tokens/tokens.css` が最新かを確かめる |
