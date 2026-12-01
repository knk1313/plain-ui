# 描き方

グラフは、SVGを部品の中で自作して描く。グラフのライブラリ（Recharts、Chart.js、ECharts など）は使わない。

| 案 | よいところ | 困るところ |
| --- | --- | --- |
| SVGを自作する（採用） | 依存が増えない。色をトークンのクラス（`fill-chart-1`）で塗れ、ライトとダークがCSS変数で切り替わる。説明、値の表、凡例、ツールチップを、ほかの部品と同じ決まりで作れる | 目盛りの計算、ラベルの間引き、マウスの位置の判定を自分で書く |
| グラフのライブラリを使う | 種類が多く、計算や操作がそろっている | 使う側のバンドルが大きくなる。色や文字をライブラリの設定で渡すことになり、トークンと二重に持つ。読み上げや動きの扱いがライブラリごとに違い、決まりに合わせる上書きが増える |

原則の「Plain to build」に沿い、配る部品の依存を増やさないため、自作を選んだ（[#67](https://github.com/knk1313/plain-ui/issues/67)）。作るのは、目盛りの計算、軸、凡例、ツールチップ、枠のような共通の部品と、グラフの種類ごとの描き方だけである。

項目の名前と値を文字で読ませる棒リスト（`BarList`）だけは、SVGではなくHTMLの要素で描く。理由は [components/bar-list.md](../components/bar-list.md) の「棒リストの作り方」に書く。

共通の部品は、`components/chart/` に置き、グラフの部品の中だけで使う。使う側には書き出さない。新しい種類のグラフは、共通の部品を組み合わせて作る。

| 共通の部品 | 受け持つこと |
| --- | --- |
| `ChartFrame`、`ChartLayout` | 名前、要点の説明、表への切り替え、凡例、値の軸の名前、図の大きさ、値の表、値がないときの文。系列の凡例の代わりの凡例（`legend`）と系列の数の上限（`maxSeries`）を、グラフの種類ごとに選べる。`ChartLayout` は値の表をグラフの種類ごとに受け取る枠で、`ChartFrame` は項目の軸を持つグラフ（棒、折れ線）の値の表を作って `ChartLayout` に渡す。値の軸を持たないグラフ（ファネル）は軸の名前を出さず（`valueAxis`）、値の表に列を足せる（`extraColumns`）。ヒートマップは、系列を行にした値の表（`seriesAsRows`）にする |
| `ValueAxis`、`CategoryAxis`、`layoutPlot`、`HoverGuide` | 値の軸の目盛りと線、省略の印、項目の軸の名前、描く範囲の計算、マウスを乗せた項目の縦の線 |
| `HorizontalValueAxis`、`layoutScatterPlot` | 横の軸も値の軸のグラフ（散布図）の、横の値の軸の目盛りと線、描く範囲の計算 |
| `RightValueAxis`、`layoutDualPlot` | 右の値の軸の目盛りの値と、左右の目盛りをそろえた描く範囲の計算（複合チャートで、単位が違うときだけ） |
| `Legend` | 凡例。名前の後ろに値（`value`）を書ける。軸を持たず、値を図に書けないグラフ（円形の進み、段階の横棒）が使う |
| `heatmap.tsx`（`HeatmapLegend`、`HeatmapSwatch`、`heatmapStepSize`、`heatmapStepOf`） | ヒートマップの段の色、段の幅の計算、段の凡例と見本。`HeatmapChart` と `ContributionChart` で共通に使う |
| `ChartTooltip`、`useChartHover`、`usePointerPick` | マウスを乗せた項目と、タッチの画面で押した項目（ヒートマップでは行と列）の判定と、値のツールチップ。項目を横に並べるグラフは横の位置で、段階を縦に並べるファネルは縦の位置で判定する。項目の帯で決めないグラフ（レーダーチャート）は、`usePointerPick` に判定の関数を渡す |
| `SeriesMarker`、`SeriesPattern`、`BarSwatch`、`LineSwatch`、`AreaSwatch`、`PointSwatch` | 系列の描き分け（印の形、棒の模様、エリアの面の薄さ、凡例の見本） |
| `linePath` | 折れ線の線。値のない項目で線を切る |
| `Sparkline` | 軸、目盛り、凡例、ツールチップのない小さな折れ線。統計カード（[components/stat-card.md](../components/stat-card.md)）で、推移の形だけを見せる。読み上げから外す |
| `spacing.ts` | SVGの中と、位置を計算で決めるところで使う間隔の値（「間隔」の節） |

## 禁止事項

### グラフのライブラリを入れない

決まり：`CHART-001`、検査：`lint:deps`

グラフを描くために、Recharts、Chart.js、ECharts のようなライブラリを依存パッケージに足さない。使う側のバンドルが大きくなり、色や読み上げをライブラリの設定で二重に持つことになる。`components/chart/` の共通の部品で、SVGを描く。

```text
<!-- NG -->
pnpm add recharts

<!-- OK：components/chart/ の共通の部品を組み合わせて、SVG を描く -->
components/<グラフの名前>/<グラフの名前>.tsx
```

### 足し合わせて意味のない値を積み上げない

決まり：`CHART-010`、検査：`review`

エリアチャートの `stacked` で、足し合わせて意味のない値（平均、割合、中央値、別々の基準の指数など）を積み上げない。いちばん上の縁が合計に見え、ありもしない合計を読ませる。積み上げるのは、件数や容量のように、系列を足すと全体になる量だけにする。足せない値は、積み上げずに重ねるか、折れ線グラフで示す。

```tsx
// NG：窓口ごとの平均の応答時間を積み上げ、上の縁が「合計の応答時間」に見える
<AreaChart label="窓口ごとの平均の応答時間" description="…" labels={months} series={averageBySupportChannel} unit="分" stacked />

// OK：窓口ごとの件数を積み上げ、上の縁がすべての問い合わせの数になる
<AreaChart label="窓口ごとの問い合わせ" description="…" labels={months} series={countBySupportChannel} unit="件" stacked />
```

### 積み上げるエリアに負の値を入れない

決まり：`CHART-011`、検査：`review`

エリアチャートの `stacked` の系列に、負の値を入れない。負の値の系列は、その下の系列の面に食い込んで描かれ、どの面がどの系列の量か読み取れなくなる。増減のように負の値がある系列は、積み上げずに重ねるか、折れ線グラフで示す。`AreaChart` は、積み上げる系列に負の値があると、開発時に知らせる。

```tsx
// NG：前の月との差（負の値を含む）を積み上げる
<AreaChart label="前の月からの増減" description="…" labels={months} series={[{ name: "増減", values: [12, -5, 8] }]} stacked />

// OK：負の値を含む系列は、積み上げずに描く
<LineChart label="前の月からの増減" description="…" labels={months} series={[{ name: "増減", values: [12, -5, 8] }]} />
```

### 棒リストの項目を、値の大きい順のほかに並べない

決まり：`CHART-012`、検査：`review`

棒リスト（`BarList`）の項目を、名前の順や登録した順のように、値の大きさと関係のない順に並べない。棒の長さが上下でばらつき、どの項目が多いかを順位で読み取れない。値の大きい順に並べて渡し、「その他」のようなまとめた項目だけは、値によらず末尾に置く。部品は並べ替えないので、使う側で並べる。

```tsx
// NG：名前の順に並べる
<BarList label="フォルダごとのドキュメント" description="…" items={folders.sort((a, b) => a.name.localeCompare(b.name))} />

// OK：値の大きい順に並べ、「その他」は末尾に置く
<BarList label="フォルダごとのドキュメント" description="…" items={[...topFolders.sort((a, b) => (b.value ?? 0) - (a.value ?? 0)), others]} />
```

### 時間に沿った推移を、棒リストで示さない

決まり：`CHART-013`、検査：`review`

月ごとの問い合わせのような、時間に沿った推移を、棒リスト（`BarList`）で縦に並べて示さない。時間は左から右へ読むので、上から下に並べると増えたか減ったかを読み取りにくく、値の大きい順に並べる決まり（CHART-012）とも合わない。推移は `LineChart` か `BarChart` で示す。

```tsx
// NG
<BarList label="月ごとの問い合わせ" description="…" items={[{ name: "4月", value: 120 }, { name: "5月", value: 186 }]} />

// OK
<LineChart label="月ごとの問い合わせ" description="…" labels={["4月", "5月"]} series={[{ name: "問い合わせ", values: [120, 186] }]} />
```

### ファネルを台形や漏斗の形で描かない

決まり：`CHART-016`、検査：`review`

ファネルチャートを、段階ごとに細くなる台形や、漏斗の形で描かない。台形の幅は上の辺と下の辺で違い、どの幅が段階の数なのかが読み取れない。面積で見ると、数の差が実際より大きく、または小さく見える。段階ごとに左端をそろえた横の棒を描き、数と割合を文字で添える（[components/funnel-chart.md](../components/funnel-chart.md)）。

```tsx
// NG：段階ごとに台形を描く
<path d={`M${x0} ${top}L${x1} ${top}L${x2} ${bottom}L${x3} ${bottom}Z`} className="fill-chart-1" />

// OK：FunnelChart で、横の棒を段階の順に並べる
<FunnelChart label="申し込みまでの流れ" description="…" labels={stages} values={counts} unit="人" />
```

### 段階の割合を、何に対する割合かを書かずに出さない

決まり：`CHART-017`、検査：`review`

ファネルの段階の割合を、「25%」とだけ書いて出さない。前の段階に対する割合なのか、最初の段階に対する割合なのかが分からず、同じ数を別の意味に読み違える。図では「前の段階の25%」と書き、値の表では列の見出しを「前の段階から進んだ割合」にする。

```text
<!-- NG -->
入力を始めた　25%　3,120人

<!-- OK -->
入力を始めた　前の段階の25%　3,120人
```

### 散布図の重なった点を隠さない

決まり：`CHART-018`、検査：`review`

散布図の点を、不透明に塗りつぶして重ねない。後から描いた点が前の点を隠し、点がいくつ集まっているかが分からない。点をまとめて、ます目ごとの密度（六角形のます目、濃さの地図）で描くこともしない。ほかのグラフと見た目の決まりが変わり、点ごとの値をツールチップと値の表で読めなくなる。点の中を半透明に塗り、輪郭を系列の色の線で描く。

```tsx
// NG：不透明に塗りつぶして、重なった点を隠す
<circle cx={x} cy={y} r={4} className="fill-chart-1" />

// OK：中を半透明に塗り、輪郭を系列の色で描く
<SeriesMarker index={0} x={x} y={y} paint="translucent" />
```

### 散布図の点を線でつながない

決まり：`CHART-019`、検査：`review`

散布図の点を、並べた順に線でつながない。散布図の点には順がなく、線を引くと、横の値に沿った推移や、点の順番に意味があるように読める。時間に沿った推移を見せるときは、折れ線グラフ（`LineChart`）を使う。2つの値の傾向は、要点の説明に書く。

```tsx
// NG：点を線でつなぐ
<path d={points.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join("")} className="stroke-chart-1" />

// OK：点だけを描き、傾向は description に書く
<ScatterChart label="店舗ごとの売り場の広さと売上" description="売り場が広い店ほど、売上が多い傾向があります。" series={series} />
```

### 正と負のある値を、ヒートマップで描かない

決まり：`CHART-021`、検査：`review`

前の月からの増減のように、正と負のある値を、ヒートマップで描かない。段は薄いから濃いへの1方向なので、負の値が「少ない」に見え、減ったことが読み取れない。増減は、棒グラフで 0 の線の上下に描くか、表で示す。`HeatmapChart` は、負の値を渡すと、開発時に知らせる。

```tsx
// NG：増減をヒートマップで描く
<HeatmapChart label="部署と月ごとの申請の増減" description="…" labels={months} series={[{ name: "営業部", values: [12, -8, 3] }]} />

// OK：申請の数そのものをヒートマップで描き、増減は棒グラフか表で示す
<HeatmapChart label="部署と月ごとの申請" description="…" labels={months} series={[{ name: "営業部", values: [42, 34, 37] }]} />
```

### 単位や尺度の違う項目を、1つのレーダーチャートに並べない

決まり：`CHART-022`、検査：`review`

レーダーチャートの軸に、「点」と「円」のような単位の違う項目や、満点の違う項目を並べない。レーダーチャートは、どの軸も中心の0から同じ目盛りで描くので、値の大きい単位の軸だけが外へ伸び、形で比べられない。同じ単位と尺度にそろえた項目だけを軸にし、そろえられないときは、項目ごとの棒グラフか表で示す。

```tsx
// NG：点数と件数を同じ目盛りに並べる
<RadarChart labels={["満足度", "問い合わせの数", "解決率"]} series={[{ name: "今期", values: [4.2, 1204, 86] }]} />

// OK：どの項目も5点満点の評価にそろえる
<RadarChart labels={["操作のしやすさ", "速さ", "検索の正確さ"]} series={[{ name: "今期", values: [4.5, 4.2, 2.8] }]} unit="点" />
```

### レーダーチャートの多角形を塗りつぶさない

決まり：`CHART-023`、検査：`review`

レーダーチャートの系列の多角形を、系列の色や半透明の色で塗りつぶさない。重なった系列の線と印が塗りの下に隠れ、色が混ざって、どの系列の面かが分からなくなる。半透明の塗りは、トークンにない色になり、背景との比も測れない。多角形は線と印だけで描き、系列は線の種類と印の形で描き分ける。

```tsx
// NG：系列の色で、半透明に塗る
<path d={d} className="fill-chart-2/30 stroke-chart-2" />

// OK：塗らずに、線の種類と印で描き分ける
<path d={d} fill="none" strokeDasharray={SERIES_DASH[1]} className={SERIES_STROKE[1]} />
<SeriesMarker index={1} x={x} y={y} />
```

### 円形の進みに、4つ以上のリングを重ねない

決まり：`CHART-024`、検査：`review`

円形の進み（`RadialChart`）に、4つ以上のリングを重ねない。内側のリングほど半径が小さく、同じ割合でも弧が短く見えるので、リングが増えるほど、内側と外側の割合を弧の長さで見比べられなくなる。真ん中も狭くなり、どのリングが何かを見本の形で見分けにくい。4つ以上は、リングを分けた図にするか、`BarList` か表で示す。`RadialChart` は、4つ以上のリングを渡すと3つまでを描き、開発時に知らせる。値の表には、すべてのリングを出す。

```tsx
// NG：5つの目標を1つの図に重ねる
<RadialChart label="今月の目標" description="…" items={fiveGoals} />

// OK：3つまでにし、ほかの目標は表で示す
<RadialChart label="今月の主な目標" description="…" items={threeMainGoals} />
```

### ゲージに針を描かない

決まり：`CHART-025`、検査：`review`

ゲージ（`RadialChart` の `shape="half"`）に、今の値を指す針を描かない。針の細い線は背景との 3:1 を保ちにくく、針の先がどの値を指しているかは目盛りがないと読めない。速度計の飾りに見え、Plain UI の白黒を基本にした見た目とも合わない。半円の弧を今の値まで塗り、真ん中に数値を書く。

```tsx
// NG：半円の上に針を重ねる
<line x1={cx} y1={cy} x2={cx + r * Math.cos(angle)} y2={cy + r * Math.sin(angle)} className="stroke-foreground" />

// OK：弧を今の値まで塗り、数値を書く
<RadialChart label="サポートの満足度" description="…" items={[{ name: "満足度", value: 72 }]} shape="half" unit="点" maxLabel="満点" />
```

### 上限や目標のない量を、円形の進みで描かない

決まり：`CHART-026`、検査：`review`

問い合わせの数や売上のように、決まった上限や目標のない量を、円形の進みやゲージで描かない。弧の長さは目標に対する割合を示すので、目標がないと、どこまで塗るかを決めるために、いちばん大きい値や切りのよい数を仮の目標にすることになり、ありもしない「達成の度合い」を読ませる。目標があるときだけ `max` に渡し、目標のない量は `BarList` や `BarChart` で比べる。`RadialChart` は、負の値か、0 以下の `max` を渡すと、開発時に知らせる。

```tsx
// NG：目標のない問い合わせの数を、いちばん多い月を max にして描く
<RadialChart label="今月の問い合わせ" description="…" items={[{ name: "問い合わせ", value: 186, max: 240 }]} unit="件" />

// OK：目標のない量は、ほかの項目と比べる
<BarList label="窓口ごとの問い合わせ" description="…" items={countBySupportChannel} unit="件" />
```

### 範囲の外の日や、記録していない日を、0 で埋めない

決まり：`CHART-027`、検査：`review`

貢献の記録（`ContributionChart`）の `values` を、記録を始める前の日、まだ来ていない日、記録を止めていた日の分まで 0 で埋めて渡さない。0 の日は1段目で塗られ、「何もしなかった日」に見えるので、記録のない時期を、量の少ない時期と読み違える。範囲は `start` と `values` の数で決め、範囲の外の日は渡さない。範囲の中で記録していない日は `null` にする。

```tsx
// NG：記録を始めた6月より前を、0 で埋めて1年にする
<ContributionChart label="日ごとの更新" description="…" start={new Date(2026, 0, 1)} values={[...Array(151).fill(0), ...fromJune]} />

// OK：記録を始めた日から渡し、止めていた日は null にする
<ContributionChart label="日ごとの更新" description="…" start={new Date(2026, 5, 1)} values={fromJune} />
```

### サンキー図の流れを、元の項目へ戻さない

決まり：`CHART-028`、検査：`review`

サンキー図（`SankeyChart`）の流れを、前の段の項目へ戻さない（「料金のページ」から「事例のページ」へ行き、また「料金のページ」へ戻る）。サンキー図は左から右へ流れを読むので、戻る流れは、どの段に置いても左へ向かう帯になり、量がどこから来たのかを追えない。同じ項目を2度通る経路は、「料金のページ（2回目）」のように別の項目の名前にするか、表で示す。`SankeyChart` は、元へ戻る流れ（同じ項目への流れを含む）だけを描かず、値の表に残して、開発時に知らせる。

```tsx
// NG：料金のページへ戻る
links={[{ source: "料金のページ", target: "事例のページ", value: 900 }, { source: "事例のページ", target: "料金のページ", value: 400 }]}

// OK：2度目は別の項目にする
links={[{ source: "料金のページ", target: "事例のページ", value: 900 }, { source: "事例のページ", target: "料金のページ（2回目）", value: 400 }]}
```

### 段階の横棒に、足し合わせて全体にならない値を並べない

決まり：`CHART-030`、検査：`review`

段階の横棒（`StackedBar`）に、平均、割合、中央値や、複数の答えを選べるアンケートの数のように、足し合わせても全体にならない値を並べない。棒の幅いっぱいを和として割合で分けるので、ありもしない全体の中の割合を読ませる。並べるのは、件数や容量のように、段階を足すと全体になる、0 以上の量だけにする。足せない値は、`BarList` や `BarChart` で比べる。`StackedBar` は、負の値を渡すと、開発時に知らせる。

```tsx
// NG：複数選べる質問の答えの数を、全体の割合に見せる
<StackedBar label="使っている機能" description="…" items={[{ name: "検索", value: 820 }, { name: "共有", value: 640 }, { name: "履歴", value: 310 }]} unit="人" />

// OK：答えた人に対する割合は、項目ごとに比べる
<BarList label="使っている機能" description="…" items={[{ name: "検索", value: 82 }, { name: "共有", value: 64 }, { name: "履歴", value: 31 }]} unit="%" />
```
