# npmへの公開

このドキュメントでは、Plain UIのパッケージ（`@knk1313/plain-ui`）をnpmに公開する手順を書く。公開するのは、このリポジトリを持つ人である。使う側のプロジェクトでは読まなくてよい。

パッケージは、`package.json` の `version` を上げたPRをmainに入れると、ワークフロー（`.github/workflows/publish.yml`）が検査してからnpmに公開する。npmの認証は、トークンではなくtrusted publishing（GitHub ActionsのOIDC）で行うので、Secretsにトークンを置かない。

## 初めの1回

trusted publishingは、npmにあるパッケージに設定するので、初めの1回だけは手元から公開する。

1. npmのアカウントを作り、2段階認証を有効にする。パッケージ名の `@knk1313` は、npmのユーザー名（または組織の名前）が `knk1313` のときだけ使える
2. 手元で `npm login` を実行してサインインする
3. mainを取り込んだ手元で、`pnpm install` の後に `pnpm check:package` が通ることを確かめ、`npm publish` を実行する（`publishConfig.access` が `public` なので、公開のパッケージになる。2段階認証のコードを聞かれる）
4. npmjs.comのパッケージの設定の「Trusted Publisher」で、GitHub Actionsを選び、オーナー `knk1313`、リポジトリ `plain-ui`、ワークフローのファイル名 `publish.yml` を登録する。「Allowed actions」で `npm publish` にも印を付ける

Trusted Publisherの設定について、次の2点に気をつける。

- 許す操作は、既定では `npm stage publish`（公開の前に、npmjs.comで2段階認証の承認が要る形）だけである。ワークフローは `npm publish` で公開するので、`npm publish` にも印を付けないと、公開が断られる。登録した設定は後から変えられないので、印を付け忘れたら、設定を消して作り直す
- 登録した設定は、2日以内にワークフローから1回公開しないと、期限が切れて使えなくなる（npmjs.comでは「Pending validation」と出る）。手元からの公開は、この1回に数えないと思われる。次の版を出す直前に登録するか、期限が切れたら作り直す

## 2回目から

1. `package.json` の `version` を上げるPRを出し、mainに入れる（`pnpm version patch --no-git-tag-version` など）。パッチとマイナーのどちらを上げるかは、[versioning.md](./versioning.md) で決める。mainへのpushで、その版がまだnpmになければ公開する
2. 記録のために、GitHubで `v` と `version` を続けたタグ（`v0.1.1` など）のリリースを作ってよい。リリースを公開したときもワークフローは動くが、その版がもうnpmにあれば何もしない。まだなければ、タグと `version` が合うときだけ公開する

ワークフローは、`pnpm check:tokens`、`pnpm check:types`、`pnpm test`、`pnpm check:package` が通ってから、`npm publish` で公開する。provenance（どのコミットからビルドしたかの証明）は、npmが自動で付ける。コンポーネントのビルドは、`prepack`（`pnpm build:components`）が行う。配布する中身は、`package.json` の `files` に書いたもの（`tokens/tokens.css`、`tokens/tokens.values.json`、`icons`、`dist`、`docs`、リントの `scripts/lint.mjs`、`scripts/lint/`、`scripts/plain-ui-lint.mjs`）と、`README.md`、`LICENSE`、`package.json` である。手元で中身を確かめるときは、`npm pack --dry-run` を使う。
