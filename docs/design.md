# Plain UIのデザインルール

## 原則

| 原則 | 意味 |
| --- | --- |
| Plain to see | 余計な装飾がなく、どの画面でも同じに見える |
| Plain to use | すぐに使えて、propsが少なく、迷わない |
| Plain to build | CSS変数・Tailwind・標準のWeb技術だけで作る |

## ドキュメント

デザインの決まりは、次のドキュメントに分けて書く。導入のしかたは [manual.md](./manual.md) に、変更の記録のしかたは [log.md](./log.md) に、npmへの公開の手順は [publish.md](./publish.md) に、版の上げ方と壊れる変更の出し方は [versioning.md](./versioning.md) に、禁止事項に付ける決まりの名前と検査の種類は [rules.md](./rules.md) に書く。部品の見た目と使い方は、[公開したStorybook](https://knk1313.github.io/plain-ui/storybook/)で操作して確かめられる。

| ドキュメント | 決めること |
| --- | --- |
| [scenario.md](./scenario.md) | 使う人と目的、ユーザーシナリオ、動線、画面に出す情報 |
| [color.md](./color.md) | 色のトークン、コントラスト、色の使い方。話題ごとの本文と禁止事項は `color/` の中に書く |
| [typography.md](./typography.md) | 書体、文字の大きさ、行間、太さ、揃え |
| [spacing.md](./spacing.md) | 余白と間隔の段階、使う場所ごとの余白、角の丸み。話題ごとの本文と禁止事項は `spacing/` の中に書く |
| [writing.md](./writing.md) | 画面に出る日本語の書き方。話題ごとの本文と禁止事項は `writing/` の中に書く |
| [glossary.md](./glossary.md) | 用語集の形（列、載せる用語、足し方）と、見本で使う用語 |
| [navigation.md](./navigation.md) | メニュー、パンくずリスト、ヘッダー、画面の移動。話題ごとの本文と禁止事項は `navigation/` の中に書く |
| [layout.md](./layout.md) | 画面の骨格、幅、重なりと影、スクロール、押せる範囲。話題ごとの本文と禁止事項は `layout/` の中に書く |
| [components.md](./components.md) | 部品の一覧、選ぶ部品の使い分け、共通のprops、部品をまたぐ禁止事項。部品ごとの使い方、props、例、作り方、禁止事項は `components/<部品>.md` に書く |
| [form.md](./form.md) | 入力を確かめる時機、エラーを消す時機、送信したときのエラーのまとめ、保存していない変更、長いフォームの分け方、送信中と送信後、プレースホルダと初期値と補足の説明。話題ごとの本文と禁止事項は `form/` の中に書く |
| [list.md](./list.md) | 一覧の検索、絞り込み、並べ替え、ページ送り、複数選択とまとめての操作、一覧の状態とURL、かんばんのボード。話題ごとの本文と禁止事項は `list/` の中に書く |
| [interaction.md](./interaction.md) | 操作の前後の振る舞い、状態の見た目、権限と状態による操作の出し分け、動き。話題ごとの本文と禁止事項は `interaction/` の中に書く |
| [a11y.md](./a11y.md) | ページの構造、キーボードとフォーカス、読み上げ、利用環境、確かめ方 |
| [icon.md](./icon.md) | アイコンの描き方、大きさ、SVGでの実装 |
| [chart.md](./chart.md) | グラフの描き方、系列の色と描き分け、軸と目盛り、凡例、値の書き方、読み上げ、ツールチップ、動き、枠と大きさ。話題ごとの本文と禁止事項は `chart/` の中に書く |
