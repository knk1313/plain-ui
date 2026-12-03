# AGENTS.md

このファイルは、このリポジトリで動くAIコーディングエージェント（Claude Code、OpenAI Codexなど）が共通で参照する**禁止事項と最低限のチェック**を集めた索引である。

- **Claude Code**：ルートの `CLAUDE.md` が `@AGENTS.md` で取り込む
- **OpenAI Codex**：ルートの `AGENTS.md` を直接読み込む

本ファイルは、AIが**コードを書く・直す・出す**ときに踏み外してはいけない事項に絞る。

## プロジェクト概要

`README.md` を参照（技術スタック・ディレクトリ構成）。

## コマンド

| コマンド | 用途 | 実行する場所 |
| --- | --- | --- |
| `pnpm install` | 依存パッケージを入れる | リポジトリのルート |
| `pnpm build:tokens` | `tokens/tokens.json` を検査してから、`tokens/tokens.css` と `tokens/tokens.values.json` を生成する | リポジトリのルート |
| `pnpm check:tokens` | `tokens/tokens.json` の形、コントラスト比、`docs/color.md` と `docs/color/` とのずれを検査し、`tokens/tokens.css` と `tokens/tokens.values.json` が最新かを確かめる | リポジトリのルート |
| `pnpm build:components` | コンポーネントを `dist/` にビルドする | リポジトリのルート |
| `pnpm check:types` | 型を検査する（ストーリーと見本のページを含む） | リポジトリのルート |
| `pnpm storybook` | Storybookを開く。部品を変えたときは、ここで確かめる | リポジトリのルート |
| `pnpm build:storybook` | Storybookをビルドして `storybook-static/` に出す。公開のワークフロー（`.github/workflows/storybook.yml`）は、同じビルドを `site/storybook/` に出す | リポジトリのルート |
| `pnpm dev:document-manager` | 見本のページ（ドキュメントを管理するアプリ）を開く。画面を変えたときは、ここで確かめる | リポジトリのルート |
| `pnpm dev:chat` | 見本のページ（チャットアプリ）を開く。画面を変えたときは、ここで確かめる | リポジトリのルート |
| `pnpm dev:landing` | 公開するサイトのランディングページを開く。画面を変えたときは、ここで確かめる | リポジトリのルート |
| `pnpm build:landing` | ランディングページを `site/` にビルドする。公開のワークフロー（`.github/workflows/storybook.yml`）が、この後で画面の見本を `site/screens/` に、Storybookを `site/storybook/` にビルドする | リポジトリのルート |
| `pnpm dev:screens` | 見本のページ（ダッシュボード、プロジェクトのボード、プロフィール、AIの画面）を開く。画面は、URLの `#` の後ろとメニューで切り替える。画面を変えたときは、ここで確かめる | リポジトリのルート |
| `pnpm build:screens` | 画面の見本を `site/screens/` にビルドする。`pnpm build:landing` の後で実行する（ランディングページのビルドは `site/` を空にする） | リポジトリのルート |
| `pnpm screenshot` | 見本のページの画面を、幅（1280px、390px）とモードごとに `screenshots/` へ撮る。画面を変えたPRには、撮った画像を載せる。ほかの作業と並べて撮るときは、`PW_PLAYGROUND_PORT=<ポート>`（ドキュメントを管理するアプリ。既定は5174）、`PW_CHAT_PORT=<ポート>`（チャットアプリ。既定は5175）、`PW_LANDING_PORT=<ポート>`（ランディングページ。既定は5176）、`PW_SCREENS_PORT=<ポート>`（画面の見本。既定は5177）でポートを変える | リポジトリのルート |
| `pnpm screenshot:components` | Storybookをビルドし、部品のストーリーを1つずつ、ライトとダークで `screenshots/components/` へ撮る。部品を変えたPRには、変えた部品の画像を載せる（`--grep "<部品の title>"` で絞れる）。ほかの作業と並べて撮るときは、`PW_STORYBOOK_PORT=<ポート>` でポートを変える（既定は6007）。PlaywrightのChromiumがなければ、`PW_CHROME_PATH=<Chromeのパス>` で入っているChromeを使う | リポジトリのルート |
| `pnpm check:visual` | 基準のブランチ（既定は `origin/main`、なければ `main`）を一時の作業用コピーに取り出し、そことこのツリーで、見本のページと部品の画像を撮って比べる。変わった・増えた・減った画像を `visual-report/`（前・後・差分と `index.html`）に出し、違いがあれば終了コード1で終わる。画面や部品を変えたときに実行し、変わるはずの画像だけが変わっているかを確かめる。`--only playground` か `--only components` で範囲を、`--grep "<部品の title>"` で部品を（部品だけに効く）、`--base <ref>` で基準を絞れる。`--no-fail` を付けると、違いがあっても終了コードが0になる。CI の「見た目の差分」が、PR で同じ検査を動かして成果物に出す。知らせるだけで、PR は止めない | リポジトリのルート |
| `pnpm test` | コンポーネントの振る舞いのテスト、`lib/` の関数のテスト、見本のページの振る舞いのテスト（`playground/*/src/**/*.test.tsx`）と、部品の構成（本体、`index.ts`、ストーリー、テスト、`components/index.ts` からの書き出し、`docs/components/` のドキュメントとその索引）がそろっているかのテストを実行する。部品を足したときは、これが通ることを確かめる | リポジトリのルート |
| `pnpm check:alignment` | Storybookをビルドし、部品のストーリーを1280pxと390pxで描いて、横に並べたアイコンの中央が、隣の文字の1行目の中央からずれていないかを測る。部品を変えたときに実行する（`--grep "<部品の title>"` で絞れる）。ポートとブラウザは、`pnpm screenshot:components` と同じ環境変数で変えられる | リポジトリのルート |
| `pnpm check:a11y` | Storybookをビルドし、すべてのストーリーを、ライトとダーク、1280pxと390pxで描いて、axe（WCAG 2.2 AA）で検査する。違反があれば、ストーリー、規則、場所を出して落とす。直せない違反は、`.storybook/e2e/a11y-allowlist.json` に、理由つきで載せる（理由のないもの、使われていないものは落ちる）。部品や画面を変えたときに実行する。ポートとブラウザは `pnpm check:alignment` と同じ環境変数で変えられる | リポジトリのルート |
| `pnpm lint` | 部品と見本のページのコードが、`docs/` の決まりを守っているかを調べる。エラーには、決まりの名前、題、ドキュメントの場所を出す。分野ごとに `pnpm lint:colors` のように選べる。決まりの例外は、その行かすぐ上の行に、理由を付けた `// lint-ignore <決まりの名前> <理由>` で書く。部品や画面を変えたときに実行する。使う側では、同じルールをパッケージの `plain-ui-lint`（`scripts/plain-ui-lint.mjs`）で走らせる。plain-ui の中の作り方だけの決まりは、ルールに `internal: true` を付け、使う側では走らせない | リポジトリのルート |
| `pnpm check:docs` | `docs/` の禁止事項に、決まりの名前と検査の1行があるか、名前の接頭辞がファイルの場所に合うか、同じ名前が2か所にないか、`docs/` のサブフォルダを含むリンクの先のファイルと見出しがあるか、`x.md の「見出し」` と `x.md の COLOR-002` の形の参照が、索引ではなく本文のあるファイルを指しているか（部品と見本のページのコメントも含む）を調べる。ドキュメントを変えたときに実行する。成功すると、接頭辞ごとのいちばん大きい番号を出す | リポジトリのルート |
| `pnpm check:package` | コンポーネントをビルドしてから、使う側と同じ形で、`@knk1313/plain-ui/icons`、`@knk1313/plain-ui/components`、`tokens.css`、`tokens.values.json` を読み込めるかを確かめる。`docs/` がサブフォルダの中まで入り、リンクの先がパッケージの中にあるか、npmに公開できる設定（`private` がない、`publishConfig.access` が `public`、`LICENSE` がある）かと、使う側に見立てたフォルダで `plain-ui-lint` が決まりから外れたコードを落とすかも確かめる（`pnpm install` の後） | リポジトリのルート |
| `pnpm check` | 速い検査（`check:tokens`、`check:docs`、`lint`、`check:types`、`test`、`check:package`）を順に走らせる。1つが落ちても残りを走らせ、最後に、通ったものと落ちたものを並べる。1〜2分で終わる。PRを出す前に、いつも実行する | リポジトリのルート |
| `pnpm check:render` | Storybookを1回ビルドし、`check:alignment` と `check:a11y` を続けて走らせる。PlaywrightのChromiumが要る。部品や画面を変えたときに、PRを出す前に実行する。ポートとブラウザは `pnpm check:alignment` と同じ環境変数で変えられる | リポジトリのルート |

## 生成物

`tokens/tokens.css` と `tokens/tokens.values.json` は `tokens/tokens.json` から生成するファイルである。手で編集しない。値を変えるときは `tokens.json` を編集してからビルドし、checkを通す。

## 完了の前に確かめる

「できた」と返答する前に、`pnpm check` を実行し、部品や画面を変えたときは `pnpm check:render` と `pnpm check:visual` も実行して、結果を返答に書く。そのほかに、変えたものに合わせて、上の表のコマンドを実行する。画面を変えたときは、画面を開いて確かめる。実行できなかった検査は、実行できなかったと書く。

PRを出す前に、差分を新しい文脈でレビューする（Claude Codeなら `/code-review`。認証や入力の扱いに触れる変更は `/security-review` も）。同じ指摘が繰り返し出るなら、このファイルに決まりとして書き足す。

## git操作

**gitを操作しない**。次の操作は、すべて人間が行う。人間が明示的に依頼したときだけ実行する。

- ブランチの作成・切り替え
- `add`、`commit`、`push`、`merge`、`rebase`、`reset`、`stash`
- PRの作成

コードの変更は、作業ツリーに残すところまでで止める。状態を確認する読み取り専用のコマンド（`git status`、`git log`、`git diff` など）は実行してよい。

## ドキュメント

**ドキュメントと既存のコードが食い違うときは、動いているコードを正とする**。

- コードを変えたら、それを説明するドキュメントも同じ変更の中で直す
- ほかの食い違いは、正しい中身がコードから確かめられ、1つの節に収まるなら、その場で直して返答に書く
- コードのほうが誤りかもしれないもの、方針や仕様を変えるもの、1つの節を超えるものは直さず、最後の返答で挙げる
- 情報を増やしすぎない。コードを読めばわかることは書かず、ほかの文書にあることはリンクにする。書き足す前に、古い記述を消せないか見る
- Markdownの文書は、AGENTS.mdを含め、1ファイル10,000文字以内にする（数え方：UTF-8のロケールで`wc -m`）。新しく超えるなら削るか、ファイルを分けてリンクする。すでに超えているファイルは、触っても文字数を増やさない

## 規約

- **コミットメッセージ**：日本語。1行目に `feat:` などの種別prefixを付ける（`feat`、`fix`、`refactor`、`perf`、`chore`、`docs`、`test`、`ci`）。
- **Issue**：タイトルに種別prefixを付ける。本文は `.github/ISSUE_TEMPLATE/` のテンプレート（`機能追加.md` か `バグ修正.md`）を選び、その見出し構成のまま全項目を埋める。調査タスクは `機能追加.md` を使う。
- **PR**：`.github/pull_request_template.md` の見出し構成のまま全項目を埋める。
- **コードのコメント・ドキュメント文字列**：日本語で書く。
