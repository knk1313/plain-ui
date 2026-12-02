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
import { Button } from "@knk1313/plain-ui/components";
```

`tokens.css` で色と書体が、`icons` でアイコン（Lucide）が、`components` でコンポーネントが使えるようになる。アイコンとコンポーネントにはReactが要る。詳しくは [docs/manual.md](./docs/manual.md) に書く。

使う側のコードが決まりを守っているかは、パッケージに入っているリントで調べる。

```bash
pnpm exec plain-ui-lint src
```

## npmへの公開

パッケージは、GitHubでリリースを公開すると、ワークフロー（`.github/workflows/publish.yml`）が検査してからnpmに公開する。npmの認証は、トークンではなくtrusted publishing（GitHub ActionsのOIDC）で行うので、Secretsにトークンを置かない。

### 初めの1回

trusted publishingは、npmにあるパッケージに設定するので、初めの1回だけは手元から公開する。

1. npmのアカウントを作り、2段階認証を有効にする。パッケージ名の `@knk1313` は、npmのユーザー名（または組織の名前）が `knk1313` のときだけ使える
2. 手元で `npm login` を実行してサインインする
3. mainを取り込んだ手元で、`pnpm install` の後に `pnpm check:package` が通ることを確かめ、`npm publish` を実行する（`publishConfig.access` が `public` なので、公開のパッケージになる。2段階認証のコードを聞かれる）
4. npmjs.comのパッケージの設定の「Trusted Publisher」で、GitHub Actionsを選び、オーナー `knk1313`、リポジトリ `plain-ui`、ワークフローのファイル名 `publish.yml` を登録する。「Allowed actions」で `npm publish` にも印を付ける

Trusted Publisherの設定について、次の2点に気をつける。

- 許す操作は、既定では `npm stage publish`（公開の前に、npmjs.comで2段階認証の承認が要る形）だけである。ワークフローは `npm publish` で公開するので、`npm publish` にも印を付けないと、公開が断られる。登録した設定は後から変えられないので、印を付け忘れたら、設定を消して作り直す
- 登録した設定は、2日以内にワークフローから1回公開しないと、期限が切れて使えなくなる（npmjs.comでは「Pending validation」と出る）。手元からの公開は、この1回に数えないと思われる。次の版を出す直前に登録するか、期限が切れたら作り直す

### 2回目から

1. `package.json` の `version` を上げるPRを出し、mainに入れる（`pnpm version patch --no-git-tag-version` など）
2. GitHubで、`v` と `version` を続けたタグ（`v0.1.1` など）のリリースを作って公開する。タグと `version` が合わなければ、公開しない

ワークフローは、`pnpm check:tokens`、`pnpm check:types`、`pnpm test`、`pnpm check:package` が通ってから、`npm publish` で公開する。provenance（どのコミットからビルドしたかの証明）は、npmが自動で付ける。コンポーネントのビルドは、`prepack`（`pnpm build:components`）が行う。配布する中身は、`package.json` の `files` に書いたもの（`tokens/tokens.css`、`icons`、`dist`、`docs`、リントの `scripts/lint.mjs`、`scripts/lint/`、`scripts/plain-ui-lint.mjs`）と、`README.md`、`LICENSE`、`package.json` である。手元で中身を確かめるときは、`npm pack --dry-run` を使う。

## 公開したサイトとStorybook

[公開したサイト](https://knk1313.github.io/plain-ui/)のルートには、Plain UIの部品で組んだランディングページ（`playground/landing/`）を置く。部品と見本のページは、[公開したStorybook](https://knk1313.github.io/plain-ui/storybook/)で、ブラウザから操作して確かめられる。部品で組んだ画面の見本（`playground/screens/`）は、[単独のアプリ](https://knk1313.github.io/plain-ui/screens/)としても開ける。mainに入ったら、ワークフロー（`.github/workflows/storybook.yml`）でこれらをビルドし直し、1つのサイトにまとめて公開する。公開するのはmainの版だけで、PRごとのプレビューは出さない。

## 中身

| 場所 | 内容 |
| --- | --- |
| [docs/design.md](./docs/design.md) | デザインの原則と、ドキュメントの一覧 |
| [docs/components.md](./docs/components.md) | 部品の一覧（索引）。部品ごとの決まりは `docs/components/<部品>.md` に書く |
| [docs/manual.md](./docs/manual.md) | 導入と使用方法 |
| [docs/color.md](./docs/color.md) | カラートークン。話題ごとの本文と禁止事項は `docs/color/` の中に書く |
| [docs/log.md](./docs/log.md) | 変更の記録のしかた |
| [docs/rules.md](./docs/rules.md) | 禁止事項に付ける決まりの名前と、検査の種類 |
| [tokens/](./tokens/) | デザイントークン |
| [icons/](./icons/) | アイコンの読み込み口（Lucide） |
| [components/](./components/) | コンポーネントの本体（1部品1ディレクトリ） |
| [lib/](./lib/) | 部品で共通に使う小さな関数と型 |
| [.storybook/](./.storybook/) | 部品を1つずつ確かめるStorybookの設定。ストーリーは各部品のディレクトリに置く。ストーリーの `title` の分類は、その部品の決まりを書いたドキュメントの見出しにそろえる。`docs/components/` の部品は、索引の `docs/components.md` の分類の見出しにそろえる（例：`操作と入力/Button`、`ナビゲーション/Header`）。見本のページの画面は、`見本のページ/` の分類に載せる |
| [playground/](./playground/) | 見た目を確かめる見本のページ。見本ごとに1ディレクトリで、今は `document-manager/`（ドキュメントを管理するアプリ）、`chat/`（チャットアプリ）、`landing/`（公開するサイトのランディングページ）、`screens/`（ダッシュボード、プロジェクトのボード、プロフィール、チャットの始めの画面、複数のエージェントとのチャット、画像の生成の見本）がある。`document-manager/`、`chat/`、`screens/` の `stories/` に、画面を状態ごとにStorybookへ載せるストーリーを置く（`見本のページ/ドキュメント管理/一覧`、`見本のページ/チャット/会話`、`見本のページ/ダッシュボード` など） |
| [scripts/](./scripts/) | トークン、ドキュメント、パッケージの検査と、`tokens.css` の生成のスクリプト |
| [test/fixture/](./test/fixture/) | パッケージの検査に使う、使う側の見本 |
| [test/popover.ts](./test/popover.ts) | 振る舞いのテストで使う、Popover APIの最小の代わり（jsdomはPopover APIを持たないため） |
| [test/chart.ts](./test/chart.ts) | グラフのストーリーで使う、項目の上にマウスを乗せる操作 |
| [test/dialog.ts](./test/dialog.ts) | 振る舞いのテストで使う、`<dialog>` の `showModal()` と `close()` の最小の代わり（jsdomはこれらを持たないため） |

## コマンド

| コマンド | 用途 |
| --- | --- |
| `pnpm install` | 依存パッケージを入れる |
| `pnpm build:tokens` | `tokens/tokens.json` を検査してから、`tokens/tokens.css` を生成する |
| `pnpm check:tokens` | `tokens/tokens.json` を検査し、`tokens/tokens.css` が最新かを確かめる |
| `pnpm build:components` | コンポーネントを `dist/` にビルドする |
| `pnpm storybook` | Storybookを開き、部品を1つずつ確かめる |
| `pnpm build:storybook` | Storybookをビルドして `storybook-static/` に出す。公開のワークフロー（`.github/workflows/storybook.yml`）は、同じビルドを `site/storybook/` に出す |
| `pnpm dev:document-manager` | 見本のページ（ドキュメントを管理するアプリ）を開く |
| `pnpm dev:chat` | 見本のページ（チャットアプリ）を開く |
| `pnpm dev:landing` | 公開するサイトのランディングページを開く |
| `pnpm build:landing` | ランディングページを、公開するパス（`/plain-ui/`）に合わせて `site/` にビルドする。公開のワークフローは、この後で画面の見本を `site/screens/` に、Storybookを `site/storybook/` にビルドする |
| `pnpm dev:screens` | 見本のページ（ダッシュボード、プロジェクトのボード、プロフィール、AIの画面）を開く。画面は、URLの `#` の後ろ（`#/board` など）とメニューで切り替える |
| `pnpm build:screens` | 画面の見本を、公開するパス（`/plain-ui/screens/`）に合わせて `site/screens/` にビルドする。`pnpm build:landing` の後で実行する（ランディングページのビルドは `site/` を空にする） |
| `pnpm screenshot:components` | Storybookをビルドし、部品のストーリーを1つずつ、ライトとダークで `screenshots/components/` に撮る。`--grep "Tabs"` のように title で絞れる。見本のページのストーリー（`見本のページ/`）は、1280pxと390pxの幅でページ全体を撮る。撮る幅は、ストーリーの `parameters: { screenshot: { widths: [390] } }` で替えられる（768px未満でだけ開くドロワーのように、決まった幅でしか意味のない状態に使う）。1280pxのほかの幅の画像は、ファイル名の末尾に幅を付ける（`<ストーリーのid>-390-<モード>.png`）。並べて動かすときは `PW_STORYBOOK_PORT=6201` のようにポートを変える（既定は6007）。入っているChromeを使うときは `PW_CHROME_PATH=/usr/bin/google-chrome` を付ける（付けないときは、初めに `pnpm exec playwright install chromium` が要る） |
| `pnpm check:visual` | 基準のブランチ（既定は `origin/main`）と、このツリーで、見本のページと部品の画像を撮って比べ、変わった画像を `visual-report/` に前・後・差分で出す（`--only playground|components`、`--grep`、`--base <ref>`。`--no-fail` で、違いがあっても終了コード0）。CI の「見た目の差分」が、PR で同じ検査を動かす。PR は止めない |
| `pnpm screenshot` | 見本のページの画面を、Playwrightで `screenshots/` に撮る。並べて動かすときは `PW_PLAYGROUND_PORT=5201`（ドキュメントを管理するアプリ。既定は5174）、`PW_CHAT_PORT=5202`（チャットアプリ。既定は5175）、`PW_LANDING_PORT=5203`（ランディングページ。既定は5176）、`PW_SCREENS_PORT=5204`（画面の見本。既定は5177）のようにポートを変える。入っているChromeを使うときは `PW_CHROME_PATH` を付ける（付けないときは、初めに `pnpm exec playwright install chromium` が要る） |
| `pnpm check:types` | 型を検査する（ストーリーと見本のページを含む） |
| `pnpm check:alignment` | Storybookをビルドし、横に並べたアイコンと文字が縦にずれていないかを測る。ポートとブラウザは `pnpm screenshot:components` と同じ環境変数で変えられる（付けないときは、初めに `pnpm exec playwright install chromium` が要る） |
| `pnpm test` | コンポーネントの振る舞いのテスト、`lib/` の関数のテスト、部品の構成がそろっているかのテスト（`components/structure.test.tsx`）、見本のページの振る舞いのテスト（`playground/*/src/**/*.test.tsx`）を実行する |
| `pnpm check:a11y` | Storybookをビルドし、すべてのストーリーを、ライトとダーク、1280pxと390pxで描いて、axe（WCAG 2.2 AA）で検査する。直せない違反は、`.storybook/e2e/a11y-allowlist.json` に理由つきで載せる |
| `pnpm lint` | 部品と見本のページのコードが、`docs/` の決まりを守っているかを調べる（`pnpm lint:colors` のように分野を選べる）。例外は、理由を付けた `// lint-ignore <決まりの名前> <理由>` で書く。同じルールを、使う側では、パッケージの `plain-ui-lint` で走らせる（`scripts/plain-ui-lint.mjs`） |
| `pnpm check:docs` | `docs/` の禁止事項の名前の行、名前の重複、`docs/` のサブフォルダを含むリンク切れと、見出しや決まりの名前を挙げた参照が本文のあるファイルを指しているか（部品と見本のページのコメントも含む）を調べる |
| `pnpm check:package` | コンポーネントをビルドしてから、`pnpm pack` で作ったパッケージを使う側と同じ形で読み込めるかと、npmに公開できる設定（`private` がない、`publishConfig.access` が `public`、`LICENSE` がある）かと、使う側のフォルダで `plain-ui-lint` が動くかを確かめる |
