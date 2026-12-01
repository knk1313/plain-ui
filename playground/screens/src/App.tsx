import type { ReactNode } from "react";
import { Header, NavGroup, NavLink, Sidebar, SkipLink } from "../../../components/index.js";
import { AgentChat } from "./AgentChat.js";
import { Board } from "./Board.js";
import { ChatStart } from "./ChatStart.js";
import { Dashboard, dashboardNames, type DashboardKind } from "./Dashboard.js";
import { ImageGeneration, type ImageGenerationProps } from "./ImageGeneration.js";
import { AssistantProfile, MemberProfile } from "./Profile.js";
import type { AgentChatMessage } from "./data.js";
import { useRoute, type Route } from "./router.js";

// 画面の見本（#165）。架空のワークスペース「Plain Works」の画面を、今ある部品だけで組む。
// 画面は URL の # の後ろで切り替える（#/dashboard/money、#/board、#/profile/person、#/profile/ai、#/chat、#/agents、#/image）。
// Storybook の見本のページ（stories/）が、parameters の hash で開く画面を決める

const dashboards = Object.keys(dashboardNames) as DashboardKind[];

// メニューの定義は1か所に置き、Header の nav（768px未満のドロワー）と Sidebar（768px以上の区画）に同じものを渡す（NAVIGATION-005）
function NavItems({ path }: { path: string }) {
  return (
    <>
      {/* 今いる画面の項目を含むグループは、開いておく */}
      <NavGroup label="ダッシュボード" defaultOpen={path.startsWith("/dashboard")}>
        {dashboards.map(kind => (
          <NavLink key={kind} href={`#/dashboard/${kind}`} current={path === `/dashboard/${kind}`}>
            {dashboardNames[kind]}
          </NavLink>
        ))}
      </NavGroup>
      <NavLink href="#/board" current={path === "/board"}>
        プロジェクトのボード
      </NavLink>
      <NavGroup label="AI" defaultOpen={["/chat", "/agents", "/image"].includes(path)}>
        <NavLink href="#/chat" current={path === "/chat"}>
          チャット
        </NavLink>
        <NavLink href="#/agents" current={path === "/agents"}>
          エージェントとの会話
        </NavLink>
        <NavLink href="#/image" current={path === "/image"}>
          画像の生成
        </NavLink>
      </NavGroup>
      <NavGroup label="プロフィール" defaultOpen={path.startsWith("/profile")}>
        <NavLink href="#/profile/person" current={path === "/profile/person"}>
          青木 遥
        </NavLink>
        <NavLink href="#/profile/ai" current={path === "/profile/ai"}>
          Plain アシスタント
        </NavLink>
      </NavGroup>
    </>
  );
}

function screen({ path, params }: Route, initial: AppProps): ReactNode {
  const dashboard = path.match(/^\/dashboard\/(home|money|marketing|people)$/);
  if (dashboard) return <Dashboard kind={dashboard[1] as DashboardKind} />;
  if (path === "/board") return <Board />;
  if (path === "/chat") return <ChatStart />;
  if (path === "/agents") return <AgentChat initial={initial.agentMessages} />;
  if (path === "/image") return <ImageGeneration initialJobs={initial.imageJobs} />;
  if (path === "/profile/person") return <MemberProfile params={params} />;
  if (path === "/profile/ai") return <AssistantProfile />;
  return (
    <section className="space-y-2">
      <h1 className="text-2xl font-semibold leading-normal">この画面の見本は、まだありません</h1>
      <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">左のメニューから、見本のある画面を開いてください。</p>
    </section>
  );
}

export interface AppProps {
  /** エージェントとの会話の、最初のメッセージ。Storybook の「作業中」のストーリーで渡す。省くと見本のデータを使う */
  agentMessages?: AgentChatMessage[];
  /** 画像の生成の、最初から生成中の画像。Storybook の「生成中」のストーリーで、進みを止めた画面にするために渡す */
  imageJobs?: ImageGenerationProps["initialJobs"];
}

export function App(initial: AppProps) {
  const route = useRoute();
  return (
    <>
      {/* 見本は # の後ろで画面を切り替えるので、#main に移ると画面が変わる。移動を止めて、本文にフォーカスを移す */}
      <SkipLink
        href="#main"
        onClick={e => {
          e.preventDefault();
          document.getElementById("main")?.focus();
        }}
      />
      <Header brand="Plain Works" nav={<NavItems path={route.path} />} />
      <div className="flex">
        {/* 768px未満のメニューは Header のドロワーに任せるので、open と onClose は渡さない（COMPONENTS-051） */}
        <Sidebar belowHeader>
          <NavItems path={route.path} />
        </Sidebar>
        {/* tabIndex={-1} で、本文へ移動のリンクからフォーカスを受けられるようにする。枠は、操作できる要素ではないので出さない */}
        <main id="main" tabIndex={-1} className="@container min-w-0 flex-1 p-4 outline-none md:p-6">
          {/* 画面を移ったときに、前の画面の状態（ボードで移したカード、入力中の文）を持ち越さない */}
          <div key={route.path}>{screen(route, initial)}</div>
        </main>
      </div>
    </>
  );
}
