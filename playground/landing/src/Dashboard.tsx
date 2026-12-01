import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { MenuIcon } from "lucide-react";
import {
  Avatar,
  Badge,
  Banner,
  BarChart,
  BarList,
  Button,
  ButtonGroup,
  Calendar,
  Card,
  DataTable,
  DatePicker,
  Field,
  ErrorSummary,
  Input,
  NavGroup,
  NavLink,
  NotificationCenter,
  PasswordInput,
  Radio,
  RadioGroup,
  Sidebar,
  Slider,
  StatCard,
  TaskItem,
  TaskList,
  TextLink,
  readDataTableQuery,
  type DataTableColumn,
  type DataTableFilter,
  type DataTableSort,
} from "../../../components/index.js";
import { formatDate } from "../../../lib/date.js";
import { cn } from "../../../lib/cn.js";
import {
  documents,
  initialNotifications,
  initialTasks,
  inquiries,
  popularDocuments,
  stories,
  storyHref,
  weekdays,
  type DocumentRow,
  type DocumentStatus,
  type StoryName,
} from "./data.js";

// 部品で組んだカードを、ダッシュボードのように格子に並べる。
// 格子の列は、置き場所の幅（コンテナクエリ）で、1列、2列、3列に変える。390px の画面では1列になる（docs/layout/responsive.md）。
// 同じ行のカードは高さをそろえ、格子にすき間を空けない（grid-flow-row-dense で、空いた所に後のカードを詰める）

/** 見本のカード。中身の下に、使った部品の Storybook のページへのリンクを並べる */
function DemoCard({ names, className, children }: { names: StoryName[]; className?: string; children: ReactNode }) {
  return (
    <Card className={cn("flex min-w-0 flex-col gap-4", className)}>
      <div className="flex-1">{children}</div>
      <p className="text-sm leading-relaxed text-muted-foreground">
        Storybookで見る：
        {names.map((name, i) => (
          <span key={name}>
            {i > 0 && "、"}
            <TextLink href={storyHref(stories[name])}>{name}</TextLink>
          </span>
        ))}
      </p>
    </Card>
  );
}

/** カードの見出し */
function CardTitle({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <h3 id={id} className="text-lg font-medium leading-normal">
      {children}
    </h3>
  );
}

function sum(values: number[]) {
  return values.reduce((total, value) => total + value, 0);
}

function WeeklyChart() {
  return (
    <BarChart
      label="曜日ごとの問い合わせ"
      description="平日は毎日200件前後で、木曜日がいちばん多くなっています。"
      labels={weekdays}
      series={[{ name: "問い合わせ", values: inquiries }]}
      unit="件"
      valueLabel="問い合わせの数"
      categoryLabel="曜日"
    />
  );
}

// Calendar は幅が356pxに決まっていて、390pxの画面ではカードの内側に収まらない。
// カードの内側の幅（コンテナクエリ）が356px未満のときは、同じ選択を、入力欄から開く DatePicker で見せる。
// DatePicker の打ち込みのエラーは、離れたときに出し、エラーが出ている間だけ打ち込むたびに確かめ直す（docs/form/validation-timing.md）
function CalendarCard({ now }: { now: Date }) {
  const [value, setValue] = useState<Date | null>(() => now);
  // 打ち込んだ文字のエラー。部品から受け取り、出す時機はここで決める
  const [typedError, setTypedError] = useState<string>();
  const [error, setError] = useState<string>();
  return (
    <div className="space-y-4">
      <CardTitle id="due-date">期限</CardTitle>
      <div className="@container">
        <Calendar aria-labelledby="due-date" value={value} onChange={setValue} className="hidden @[22.25rem]:block" />
        <Field
          id="due-date-input"
          label="期限の日付"
          error={error}
          description="2026/12/1 のように、年、月、日の順に入力します。"
          className="@[22.25rem]:hidden"
        >
          <DatePicker
            value={value}
            onChange={(date, message) => {
              setValue(date);
              setTypedError(message);
              if (error) setError(message);
            }}
            onBlur={() => setError(typedError)}
          />
        </Field>
      </div>
      <p className="text-sm leading-relaxed text-muted-foreground">{value ? `期限は${formatDate(value)}です。` : "期限を選択してください。"}</p>
    </div>
  );
}

function NotificationCard({ now }: { now: Date }) {
  const [notifications, setNotifications] = useState(() => initialNotifications(now));
  const unread = notifications.filter(item => item.unread).length;
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-4">
        <CardTitle>お知らせ</CardTitle>
        <NotificationCenter
          notifications={notifications}
          now={now}
          onOpen={(opened, event) => {
            // 見本なので画面は移らず、開いた知らせを既読にするだけにする
            event.preventDefault();
            setNotifications(items => items.map(item => (item.id === opened.id ? { ...item, unread: false } : item)));
          }}
          onMarkAllAsRead={() => setNotifications(items => items.map(item => ({ ...item, unread: false })))}
        />
      </div>
      <p className="text-sm leading-relaxed text-muted-foreground">
        {unread > 0 ? `未読の知らせが${unread}件あります。` : "未読の知らせはありません。"}
      </p>
    </div>
  );
}

const menu = ["ダッシュボード", "ドキュメント", "タスク"] as const;
const settings = ["ワークスペース", "アカウント"] as const;

function SidebarCard() {
  const [current, setCurrent] = useState<string>(menu[0]);
  const [open, setOpen] = useState(false);
  // 見本なので画面は移らず、選んだ項目を今の項目にするだけにする
  const link = (name: string) => (
    <NavLink
      key={name}
      href="#sidebar"
      current={name === current}
      onClick={event => {
        event.preventDefault();
        setCurrent(name);
      }}
    >
      {name}
    </NavLink>
  );
  const items = (
    <>
      {menu.map(link)}
      <NavGroup label="設定" defaultOpen>
        {settings.map(link)}
      </NavGroup>
    </>
  );
  // Sidebar の区画は、768px以上で幅240pxに決まっている。カードが狭い（格子の2列、3列）ときに横に並べると、
  // 右側の中身が数文字の幅に潰れるので、カードの内側の幅（コンテナクエリ）が512px未満のときは、中身を区画の下に回す
  return (
    <div className="@container">
      <div className="flex flex-col @lg:flex-row">
        <Sidebar label="見本のメニュー" sticky={false} open={open} onClose={() => setOpen(false)}>
          {items}
        </Sidebar>
        <div className="min-w-0 flex-1 space-y-2 md:pt-4 md:@lg:pt-0 md:@lg:pl-4">
          <div className="md:hidden">
            <Button aria-haspopup="dialog" onClick={() => setOpen(true)}>
              <MenuIcon aria-hidden="true" className="size-4 text-secondary-icon" />
              メニューを開く
            </Button>
          </div>
          <p className="font-medium">{current}</p>
          <p className="text-sm leading-relaxed text-muted-foreground">選んだ項目の画面を、ここに出します。</p>
        </div>
      </div>
    </div>
  );
}

function TaskCard({ now }: { now: Date }) {
  const [tasks, setTasks] = useState(() => initialTasks(now));
  return (
    <div className="space-y-4">
      <CardTitle id="tasks">今週のタスク</CardTitle>
      <TaskList aria-labelledby="tasks">
        {tasks.map(task => (
          <TaskItem
            key={task.id}
            title={task.title}
            completed={task.completed}
            onCompletedChange={completed => setTasks(list => list.map(t => (t.id === task.id ? { ...t, completed } : t)))}
            due={task.due}
            assignee={task.assignee}
          />
        ))}
      </TaskList>
    </div>
  );
}

function ShareCard() {
  const [visibility, setVisibility] = useState("team");
  const [days, setDays] = useState(7);
  return (
    <div className="space-y-4">
      <CardTitle>共有の設定</CardTitle>
      <RadioGroup legend="共有の範囲" name="visibility" value={visibility} onChange={setVisibility}>
        <Radio value="private">自分だけ</Radio>
        <Radio value="team">チームのメンバー</Radio>
        <Radio value="public">リンクを知っている全員</Radio>
      </RadioGroup>
      <Field id="link-days" label="リンクの有効期間" description="1日から30日まで選べます。">
        <Slider value={days} onChange={setDays} min={1} max={30} unit="日" />
      </Field>
    </div>
  );
}

// ログインの入力欄。画面の並びの順に置き、エラーのまとめのリンクにも使う
const loginFields = [
  { name: "username", id: "login-username", label: "ユーザー名" },
  { name: "password", id: "login-password", label: "パスワード" },
] as const;

function LoginCard() {
  const [values, setValues] = useState({ username: "", password: "" });
  const [errors, setErrors] = useState<{ username?: string; password?: string }>({});
  // 送信したときにエラーだった入力欄の名前。2つ以上のときだけ作り、入力欄から離れたときには足さない（docs/form/submit-errors.md）
  const [summary, setSummary] = useState<string[]>([]);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const validate = (name: "username" | "password", value: string) =>
    value !== "" ? undefined : name === "username" ? "ユーザー名を入力してください。" : "パスワードを入力してください。";

  const submit = (event: FormEvent) => {
    event.preventDefault();
    // Enterキーでの送信も含め、送信中は2回目を受け付けない（docs/form/submitting.md）
    if (pending) return;
    const next = { username: validate("username", values.username), password: validate("password", values.password) };
    setErrors(next);
    const invalid = loginFields.filter(field => next[field.name]);
    setSummary(invalid.length >= 2 ? invalid.map(field => field.name) : []);
    if (invalid.length > 0) {
      document.getElementById(invalid[0].id)?.focus();
      return;
    }
    setPending(true);
    setDone(false);
    timer.current = setTimeout(() => {
      setPending(false);
      setDone(true);
    }, 1500);
  };

  const bind = (name: "username" | "password") => ({
    value: values[name],
    onChange: (event: { target: { value: string } }) => {
      const value = event.target.value;
      setValues(prev => ({ ...prev, [name]: value }));
      // 入力中は、エラーが出ている間だけ確かめ直す（docs/form/validation-timing.md）
      if (errors[name]) setErrors(prev => ({ ...prev, [name]: validate(name, value) }));
    },
    onBlur: () => setErrors(prev => ({ ...prev, [name]: validate(name, values[name]) })),
  });

  // まだ直っていないものだけを、画面の並びの順で渡す。すべて直ると空になり、まとめは消える
  const summaryItems = loginFields
    .filter(field => summary.includes(field.name) && errors[field.name])
    .map(field => ({ id: field.id, label: field.label, message: errors[field.name]! }));

  return (
    <div className="space-y-4">
      <CardTitle>ログイン</CardTitle>
      <form noValidate onSubmit={submit} className="space-y-6">
        {done && <Banner variant="info">見本のため、ログインした後の画面はありません。</Banner>}
        <ErrorSummary items={summaryItems} />
        <div className="space-y-4">
          <Field id="login-username" label="ユーザー名" error={errors.username}>
            <Input name="username" autoComplete="username" autoCapitalize="off" spellCheck={false} {...bind("username")} />
          </Field>
          <Field id="login-password" label="パスワード" error={errors.password}>
            <PasswordInput name="password" autoComplete="current-password" {...bind("password")} />
          </Field>
        </div>
        <Button type="submit" variant="primary" pending={pending} pendingLabel="ログイン中" className="w-full">
          ログインする
        </Button>
      </form>
    </div>
  );
}

function ActionCard() {
  const [last, setLast] = useState("");
  const action = (label: string) => (
    <Button key={label} onClick={() => setLast(label)}>
      {label}
    </Button>
  );
  return (
    <div className="space-y-4">
      <CardTitle>ドキュメントの操作</CardTitle>
      <ButtonGroup aria-label="ドキュメントの操作">{["共有する", "複製する", "書き出す"].map(action)}</ButtonGroup>
      <div className="flex flex-wrap gap-2">
        <Button variant="ghost" onClick={() => setLast("下書きに戻す")}>
          下書きに戻す
        </Button>
        <Button variant="danger" onClick={() => setLast("ゴミ箱に移動する")}>
          ゴミ箱に移動する
        </Button>
      </div>
      <p role="status" className="text-sm leading-relaxed text-muted-foreground">
        {last ? `「${last}」を押しました。` : "ボタンを押すと、押した操作をここに書きます。"}
      </p>
    </div>
  );
}

// 表。状態の文言とバッジの色（docs/color.md）。下書きは目的にまだ届いていないので inactive にする
const statusLabel = { draft: "下書き", shared: "共有中" } as const satisfies Record<DocumentStatus, string>;
const statusVariant = { draft: "inactive", shared: "info" } as const;
const formatIsoDate = (iso: string) => iso.replace(/^(\d+)-0?(\d+)-0?(\d+)$/, "$1年$2月$3日");

const columns: DataTableColumn<DocumentRow>[] = [
  { key: "title", header: "タイトル", cell: d => d.title, sort: { asc: "タイトル順", desc: "タイトルの逆順" }, className: "min-w-48" },
  {
    key: "status",
    header: "状態",
    cell: d => <Badge variant={statusVariant[d.status]}>{statusLabel[d.status]}</Badge>,
    className: "whitespace-nowrap text-center",
    list: true,
  },
  {
    key: "owner",
    header: "担当",
    cell: d => (
      <span className="inline-flex items-center gap-2 whitespace-nowrap">
        <Avatar name={d.owner} size="sm" decorative />
        {d.owner}
      </span>
    ),
    className: "hidden @3xl:table-cell",
  },
  {
    key: "updated",
    header: "更新日",
    cell: d => formatIsoDate(d.updatedAt),
    sort: { asc: "更新日が古い順", desc: "更新日が新しい順" },
    className: "whitespace-nowrap",
    list: true,
  },
];

const filters: DataTableFilter[] = [
  { key: "status", label: "状態", options: [{ value: "draft", label: "下書き" }, { value: "shared", label: "共有中" }] },
];
const defaultSort: DataTableSort = { key: "updated", order: "desc" };

function DocumentTable() {
  // 一覧の状態は、ふつうは URL のクエリに持つ（docs/list/paging.md の「一覧の状態とURL」）。
  // この表はランディングページの中の見本なので、ページの URL を書き換えず、Storybook のストーリーと同じく状態に持つ。
  // ページ送りを見せるため、1ページの件数を25件にして始める
  const [params, setParams] = useState(() => new URLSearchParams("per_page=25"));
  const config = { columns, filters, defaultSort };
  const query = readDataTableQuery(params, config);
  const matched = documents
    .filter(d => d.title.includes(query.q))
    .filter(d => !query.filters.status || d.status === query.filters.status)
    .sort((a, b) => {
      const by = query.sort.key === "title" ? a.title.localeCompare(b.title, "ja") : a.updatedAt.localeCompare(b.updatedAt);
      return query.sort.order === "asc" ? by : -by;
    });
  const rows = matched.slice((query.page - 1) * query.perPage, query.page * query.perPage);
  return (
    <div className="space-y-4">
      <CardTitle>ドキュメント</CardTitle>
      <div className="@container">
        <DataTable
          itemName="ドキュメント"
          {...config}
          searchParams={params}
          onNavigate={next => setParams(next)}
          renderLink={({ href, ...props }) => (
            <a
              href={href}
              {...props}
              onClick={event => {
                event.preventDefault();
                setParams(new URLSearchParams(href.slice(1)));
              }}
            />
          )}
          rows={rows}
          total={matched.length}
          rowKey={d => d.id}
          // 見本のデータは手元にあり、取得に失敗しないので、もう一度読み込むときは何もしない
          onRetry={() => {}}
          empty={{ message: "まだドキュメントがありません。", actionLabel: "ドキュメントを作成する", onAction: () => {} }}
        />
      </div>
    </div>
  );
}

export function Dashboard({ now }: { now: Date }) {
  const total = sum(inquiries);
  return (
    <div className="@container">
      <div className="grid grid-flow-row-dense gap-4 @3xl:grid-cols-2 @5xl:grid-cols-3">
        <StatCard label="今週の問い合わせ" value={total} unit="件" change={96} comparison="先週" trend={[980, 1012, 1046, 1044, 1140]} />
        <StatCard label="未対応の問い合わせ" value={36} unit="件" change={-12} comparison="先週" trend={[64, 58, 61, 48, 36]} />
        <StatCard label="1日以内の返信率" value={92.5} unit="%" change={3.5} changeUnit="ポイント" comparison="先週" trend={[86, 88, 87, 89, 92.5]} />
        <DemoCard names={["BarChart", "StatCard"]} className="@3xl:col-span-2">
          <WeeklyChart />
        </DemoCard>
        <DemoCard names={["BarList"]}>
          <BarList
            label="よく見られたドキュメント"
            description="新しいメンバーの手引きが、いちばん多く見られています。"
            items={popularDocuments}
            unit="回"
            valueLabel="見られた回数"
            categoryLabel="ドキュメント"
          />
        </DemoCard>
        <DemoCard names={["Calendar", "DatePicker"]}>
          <CalendarCard now={now} />
        </DemoCard>
        <DemoCard names={["TaskList"]}>
          <TaskCard now={now} />
        </DemoCard>
        <DemoCard names={["Radio", "Slider"]}>
          <ShareCard />
        </DemoCard>
        <DemoCard names={["Sidebar", "NavGroup"]}>
          <SidebarCard />
        </DemoCard>
        <DemoCard names={["Field", "AuthCard"]}>
          <LoginCard />
        </DemoCard>
        {/* 背の低い2枚を縦に重ねて1つの升に置き、隣のカードと高さをそろえる */}
        <div className="flex flex-col gap-4">
          <DemoCard names={["Card", "NotificationCenter"]}>
            <NotificationCard now={now} />
          </DemoCard>
          <DemoCard names={["Button", "ButtonGroup"]} className="flex-1">
            <ActionCard />
          </DemoCard>
        </div>
        <DemoCard names={["DataTable", "SearchField", "Select", "Badge", "Avatar", "Pagination"]} className="@3xl:col-span-2 @5xl:col-span-3">
          <DocumentTable />
        </DemoCard>
      </div>
    </div>
  );
}
