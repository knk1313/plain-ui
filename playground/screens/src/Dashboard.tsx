import { useState, type ReactNode } from "react";
import {
  Avatar,
  BarChart,
  BarList,
  Card,
  ContributionChart,
  FunnelChart,
  Label,
  LineChart,
  Meter,
  RadialChart,
  SankeyChart,
  StackedBar,
  StatCard,
  TaskItem,
  TaskList,
} from "../../../components/index.js";
import { formatDate } from "../../../lib/date.js";
import { formatNumber } from "../../../lib/number.js";
import {
  activityStart,
  departments,
  funnelLabels,
  funnelValues,
  income,
  joined,
  left,
  moneyFlow,
  months,
  newMembers,
  popularPages,
  spending,
  spendingBreakdown,
  teamActivity,
  todayTasks,
  trafficSeries,
  transactions,
} from "./data.js";

// ダッシュボードの4つの画面（ホーム、お金、マーケティング、人事）。
// 上に統計カードを並べ、その下にグラフのカードを格子に並べる。格子の列は、本文の幅（コンテナクエリ）で1列と2列に変える。
// 390px の画面では1列になる（docs/layout/responsive.md）

export type DashboardKind = "home" | "money" | "marketing" | "people";

export const dashboardNames: Record<DashboardKind, string> = {
  home: "ホーム",
  money: "お金",
  marketing: "マーケティング",
  people: "人事",
};

/** 画面の見出しと、何の期間の数値かを書く1文 */
function PageHeading({ title, description }: { title: string; description: string }) {
  return (
    <div className="space-y-2">
      <h1 className="text-2xl font-semibold leading-normal">{title}</h1>
      <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">{description}</p>
    </div>
  );
}

/** 統計カードの並び。1列、3列に変える */
function Stats({ children }: { children: ReactNode }) {
  return <div className="grid gap-4 @3xl:grid-cols-3">{children}</div>;
}

/** グラフのカードの格子 */
function Grid({ children }: { children: ReactNode }) {
  return <div className="grid grid-flow-row-dense gap-4 @3xl:grid-cols-2">{children}</div>;
}

/** カードの見出し */
function CardTitle({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <h2 id={id} className="text-lg font-medium leading-normal">
      {children}
    </h2>
  );
}

function Home() {
  const [tasks, setTasks] = useState(todayTasks);
  return (
    <>
      <PageHeading title="ホーム" description="チーム全体の、今週の動きです。数値は12月1日の朝の時点です。" />
      <Stats>
        <StatCard label="進行中のタスク" value={24} unit="件" change={-3} comparison="先週" trend={[31, 29, 30, 27, 24]} />
        <StatCard label="確認待ちのタスク" value={7} unit="件" change={2} comparison="先週" trend={[4, 6, 5, 5, 7]} />
        <StatCard label="今週の更新" value={186} unit="件" change={22} comparison="先週" trend={[140, 152, 171, 164, 186]} />
      </Stats>
      <Grid>
        <Card>
          <RadialChart
            label="今週の目標"
            description="タスクの完了は目標の8割に届き、レビューは残り3件です。"
            items={[
              { name: "タスクの完了", value: 32, max: 40 },
              { name: "レビュー", value: 12, max: 15 },
              { name: "ドキュメントの更新", value: 18, max: 30 },
            ]}
            unit="件"
            valueLabel="できた数"
            categoryLabel="目標"
          />
        </Card>
        <Card className="space-y-4">
          <CardTitle id="today-tasks">今日のタスク</CardTitle>
          <TaskList aria-labelledby="today-tasks">
            {tasks.map(task => (
              <TaskItem
                key={task.id}
                title={task.title}
                completed={task.completed}
                onCompletedChange={completed => setTasks(list => list.map(t => (t.id === task.id ? { ...t, completed } : t)))}
                assignee={task.assignee}
              />
            ))}
          </TaskList>
        </Card>
        <Card className="@3xl:col-span-2">
          <ContributionChart
            label="チームの更新"
            description="平日の更新が多く、10月の終わりから11月の初めにかけて増えています。"
            start={activityStart}
            values={teamActivity}
            unit="件"
            valueLabel="更新の数"
            weekStartsOn={1}
          />
        </Card>
        <Card className="space-y-2 @3xl:col-span-2">
          <Label htmlFor="storage">ワークスペースの容量</Label>
          <Meter
            id="storage"
            value={38.2}
            max={50}
            low={35}
            high={45}
            optimum={0}
            valueText="38.2 GB / 50 GB"
            levelLabels={{ good: "空きあり", fair: "残りわずか", poor: "ほぼ満杯" }}
          />
          <p className="text-sm leading-relaxed text-muted-foreground">画像と動画が、使っている容量の半分を占めています。</p>
        </Card>
      </Grid>
    </>
  );
}

// 入出金の金額を「+980万円」「−64万円」の形で書く。入金と出金は、色に加えて符号と文字で示す
function formatAmount(amount: number) {
  return `${amount >= 0 ? "+" : "−"}${formatNumber(Math.abs(amount))}万円`;
}

function Money() {
  return (
    <>
      <PageHeading title="お金" description="11月の収入と支出です。金額は税込みで、万円の単位にまるめています。" />
      <Stats>
        <StatCard label="11月の収入" value={1240} unit="万円" change={86} comparison="先月" trend={income} />
        <StatCard label="11月の支出" value={980} unit="万円" change={42} comparison="先月" trend={spending} />
        <StatCard label="手元の資金" value={5320} unit="万円" change={260} comparison="先月" trend={[4610, 4790, 4920, 5120, 5060, 5320]} />
      </Stats>
      <Grid>
        <Card className="@3xl:col-span-2">
          <BarChart
            label="月ごとの収入と支出"
            description="どの月も収入が支出を上回り、11月の差は260万円です。"
            labels={months}
            series={[
              { name: "収入", values: income },
              { name: "支出", values: spending },
            ]}
            unit="万円"
            valueLabel="金額"
            categoryLabel="月"
          />
        </Card>
        <Card className="@3xl:col-span-2">
          <SankeyChart
            label="11月のお金の流れ"
            description="収入の8割はサービスの利用料で、支出では人件費がいちばん多くなっています。"
            links={moneyFlow}
            unit="万円"
            valueLabel="金額"
          />
        </Card>
        <Card className="space-y-6">
          <StackedBar
            label="11月の支出の内訳"
            description="人件費が支出の半分を占めています。"
            items={spendingBreakdown}
            unit="万円"
            valueLabel="金額"
            categoryLabel="支出の種類"
          />
          <div className="space-y-2">
            <Label htmlFor="ad-budget">12月の広告費の予算</Label>
            <Meter
              id="ad-budget"
              value={152}
              max={200}
              low={140}
              high={180}
              optimum={0}
              valueText="152万円 / 200万円"
              levelLabels={{ good: "余裕あり", fair: "残りわずか", poor: "超えそう" }}
            />
          </div>
        </Card>
        <Card className="space-y-4">
          <CardTitle id="transactions">最近の入出金</CardTitle>
          <ul aria-labelledby="transactions" className="divide-y">
            {transactions.map(item => (
              <li key={item.id} className="flex items-start justify-between gap-4 py-4 first:pt-0 last:pb-0">
                <div className="min-w-0 space-y-1">
                  <p className="break-words font-medium">{item.name}</p>
                  <p className="text-sm text-muted-foreground">{formatDate(item.date)}</p>
                </div>
                <p className="shrink-0 whitespace-nowrap text-right">
                  <span className="sr-only">{item.amount >= 0 ? "入金" : "出金"}</span>
                  {formatAmount(item.amount)}
                </p>
              </li>
            ))}
          </ul>
        </Card>
      </Grid>
    </>
  );
}

function Marketing() {
  return (
    <>
      <PageHeading title="マーケティング" description="11月の、サイトの訪問から契約までの数です。" />
      <Stats>
        <StatCard label="サイトの訪問" value={48200} unit="人" change={5800} comparison="先月" trend={[34200, 35900, 37100, 40100, 42400, 48200]} />
        <StatCard label="新しい登録" value={1830} unit="件" change={240} comparison="先月" trend={[1210, 1340, 1290, 1480, 1590, 1830]} />
        <StatCard label="登録した人の割合" value={3.8} unit="%" change={0.1} changeUnit="ポイント" comparison="先月" trend={[3.5, 3.7, 3.5, 3.7, 3.7, 3.8]} />
      </Stats>
      <Grid>
        <Card className="@3xl:col-span-2">
          <FunnelChart
            label="訪問から契約まで"
            description="料金のページを見た人のうち、登録したのは5人に1人です。"
            labels={funnelLabels}
            values={funnelValues}
            unit="人"
            valueLabel="人数"
          />
        </Card>
        <Card className="@3xl:col-span-2">
          <LineChart
            label="流入元ごとの訪問"
            description="SNSからの訪問が、6月の2倍になりました。"
            labels={months}
            series={trafficSeries}
            unit="人"
            valueLabel="訪問した人数"
            categoryLabel="月"
          />
        </Card>
        <Card>
          <RadialChart
            label="冬のキャンペーンの目標"
            description="登録は目標の7割を超え、残りは670件です。"
            items={[{ name: "キャンペーンでの登録", value: 1830, max: 2500 }]}
            shape="half"
            unit="件"
            valueLabel="登録の数"
          />
        </Card>
        <Card>
          <BarList
            label="よく見られたページ"
            description="料金のページが、いちばん多く見られています。"
            items={popularPages}
            unit="回"
            valueLabel="見られた回数"
            categoryLabel="ページ"
          />
        </Card>
      </Grid>
    </>
  );
}

function People() {
  return (
    <>
      <PageHeading title="人事" description="12月1日の時点の、メンバーと入社の状況です。" />
      <Stats>
        <StatCard label="メンバー" value={86} unit="人" change={4} comparison="先月" trend={[72, 74, 77, 77, 82, 86]} />
        <StatCard label="12月の入社の予定" value={3} unit="人" />
        <StatCard label="有給休暇の取得率" value={62} unit="%" change={4} changeUnit="ポイント" comparison="先月" trend={[41, 46, 50, 54, 58, 62]} />
      </Stats>
      <Grid>
        <Card className="@3xl:col-span-2">
          <StackedBar
            label="部署ごとの人数"
            description="開発と営業で、メンバーの6割を占めています。"
            items={departments}
            unit="人"
            valueLabel="人数"
            categoryLabel="部署"
          />
        </Card>
        <Card className="@3xl:col-span-2">
          <BarChart
            label="月ごとの入社と退社"
            description="11月の入社は5人で、半年でいちばん多くなりました。"
            labels={months}
            series={[
              { name: "入社", values: joined },
              { name: "退社", values: left },
            ]}
            unit="人"
            valueLabel="人数"
            categoryLabel="月"
          />
        </Card>
        <Card className="space-y-4">
          <CardTitle id="new-members">12月の入社の予定</CardTitle>
          <ul aria-labelledby="new-members" className="divide-y">
            {newMembers.map(person => (
              <li key={person.id} className="flex items-center gap-2 py-4 first:pt-0 last:pb-0">
                <Avatar name={person.name} decorative />
                <div className="min-w-0 space-y-1">
                  <p className="font-medium">{person.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {person.department}、{formatDate(person.date)}に入社
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
        <Card className="space-y-2">
          <Label htmlFor="overtime">11月の残業の平均</Label>
          <Meter
            id="overtime"
            value={18}
            max={45}
            low={20}
            high={35}
            optimum={0}
            valueText="18時間 / 上限45時間"
            levelLabels={{ good: "余裕あり", fair: "多め", poor: "上限に近い" }}
          />
          <p className="text-sm leading-relaxed text-muted-foreground">サポートの部署だけが、平均で30時間を超えています。</p>
        </Card>
      </Grid>
    </>
  );
}

const screens: Record<DashboardKind, () => ReactNode> = { home: Home, money: Money, marketing: Marketing, people: People };

export function Dashboard({ kind }: { kind: DashboardKind }) {
  const Screen = screens[kind];
  return (
    <div className="space-y-6">
      <Screen />
    </div>
  );
}
