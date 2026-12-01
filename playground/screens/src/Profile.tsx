import type { ReactNode } from "react";
import {
  Avatar,
  Badge,
  Card,
  ContributionChart,
  Label,
  LinkButton,
  Meter,
  Tab,
  TabList,
  TabPanel,
  Tabs,
  TaskItem,
  TaskList,
  TextLink,
} from "../../../components/index.js";
import { formatDate } from "../../../lib/date.js";
import { formatNumber } from "../../../lib/number.js";
import { assistant, initialBoardTasks, member, memberActivity, memberActivityStart } from "./data.js";
import { replaceRoute } from "./router.js";

// プロフィールの2つの画面（人、AI）。上に名前と役割を置き、その下に中身を並べる

/** 項目の名前と値を、2列の定義リストで並べる。390px の画面では、名前の下に値を置く */
function Details({ items }: { items: { term: string; value: ReactNode }[] }) {
  return (
    <dl className="grid gap-x-6 gap-y-2 @md:grid-cols-[auto_1fr]">
      {items.map(item => (
        <div key={item.term} className="contents">
          <dt className="text-sm text-muted-foreground">{item.term}</dt>
          <dd className="break-words">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function CardTitle({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <h2 id={id} className="text-lg font-medium leading-normal">
      {children}
    </h2>
  );
}

const memberTabs = ["overview", "tasks", "activity"] as const;
type MemberTab = (typeof memberTabs)[number];

export function MemberProfile({ params }: { params: URLSearchParams }) {
  // 選んだタブは URL に持ち、開き直したときも同じタブを開く（docs/components/tabs.md）
  const requested = params.get("tab");
  const tab: MemberTab = memberTabs.includes(requested as MemberTab) ? (requested as MemberTab) : "overview";
  const tasks = initialBoardTasks.filter(task => task.assignee === member.name);
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Avatar name={member.name} size="lg" decorative />
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold leading-normal">{member.name}</h1>
          <p className="text-sm text-muted-foreground">{member.role}</p>
        </div>
      </div>
      <Tabs value={tab} onChange={value => replaceRoute(`/profile/person?tab=${value}`)}>
        <TabList aria-label={`${member.name}さんのプロフィール`}>
          <Tab value="overview">概要</Tab>
          <Tab value="tasks">担当のタスク</Tab>
          <Tab value="activity">活動</Tab>
        </TabList>
        <TabPanel value="overview" className="mt-6">
          <div className="grid gap-4 @3xl:grid-cols-2">
            <Card className="space-y-4">
              <CardTitle id="about">自己紹介</CardTitle>
              <p className="max-w-prose leading-relaxed">{member.bio}</p>
              <ul aria-label="得意なこと" className="flex flex-wrap gap-2">
                {member.skills.map(skill => (
                  <li key={skill}>
                    <Badge variant="neutral">{skill}</Badge>
                  </li>
                ))}
              </ul>
            </Card>
            <Card className="@container space-y-4">
              <CardTitle>所属と連絡先</CardTitle>
              <Details
                items={[
                  { term: "所属", value: member.team },
                  { term: "勤務地", value: member.location },
                  { term: "入社日", value: formatDate(member.joinedAt) },
                  { term: "メール", value: <TextLink href={`mailto:${member.email}`}>{member.email}</TextLink> },
                ]}
              />
            </Card>
          </div>
        </TabPanel>
        <TabPanel value="tasks" className="mt-6">
          <TaskList aria-label="担当のタスク">
            {tasks.map(task => (
              // 見本なので、完了の切り替えは保存しない。完了の列のタスクを完了にする
              <TaskItem key={task.id} title={task.title} completed={task.column === "done"} onCompletedChange={() => {}} />
            ))}
          </TaskList>
        </TabPanel>
        <TabPanel value="activity" className="mt-6">
          <Card>
            <ContributionChart
              label="更新の記録"
              description="平日に毎日更新していて、10月の半ばがいちばん多くなっています。"
              start={memberActivityStart}
              values={memberActivity}
              unit="件"
              valueLabel="更新の数"
              weekStartsOn={1}
            />
          </Card>
        </TabPanel>
      </Tabs>
    </div>
  );
}

export function AssistantProfile() {
  const { used, limit } = assistant.usage;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <Avatar name={assistant.name} size="lg" decorative />
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold leading-normal">{assistant.name}</h1>
              {/* 人ではなく AI であることを、名前の隣に文字で示す */}
              <Badge variant="neutral">AI</Badge>
            </div>
            <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">{assistant.summary}</p>
          </div>
        </div>
        <LinkButton href="#/chat" variant="primary">
          チャットを始める
        </LinkButton>
      </div>
      <div className="grid gap-4 @3xl:grid-cols-2">
        <Card className="space-y-4">
          <CardTitle id="strengths">得意なこと</CardTitle>
          <ul aria-labelledby="strengths" className="list-disc space-y-1 pl-6 leading-relaxed">
            {assistant.strengths.map(item => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </Card>
        <Card className="space-y-4">
          <CardTitle id="tools">使える道具</CardTitle>
          <ul aria-labelledby="tools" className="divide-y">
            {assistant.tools.map(tool => (
              <li key={tool.name} className="space-y-1 py-4 first:pt-0 last:pb-0">
                <p className="font-medium">{tool.name}</p>
                <p className="text-sm leading-relaxed text-muted-foreground">{tool.description}</p>
              </li>
            ))}
          </ul>
        </Card>
        <Card className="space-y-4">
          <CardTitle>指示</CardTitle>
          <p className="max-w-prose leading-relaxed">{assistant.instructions}</p>
        </Card>
        <Card className="@container space-y-6">
          <div className="space-y-2">
            <Label htmlFor="usage">今月の使える量</Label>
            <Meter
              id="usage"
              value={used}
              max={limit}
              low={limit * 0.7}
              high={limit * 0.9}
              optimum={0}
              valueText={`${formatNumber(used)}回 / ${formatNumber(limit)}回`}
              levelLabels={{ good: "余裕あり", fair: "残りわずか", poor: "上限に近い" }}
            />
            <p className="text-sm leading-relaxed text-muted-foreground">使える量は、毎月1日に戻ります。</p>
          </div>
          <Details
            items={[
              { term: "作った人", value: assistant.owner },
              { term: "更新日", value: formatDate(assistant.updatedAt) },
            ]}
          />
        </Card>
      </div>
    </div>
  );
}
