import type { ReactNode } from "react";
import { BellIcon, MoonIcon, SunIcon } from "lucide-react";
import { Button, Header, NavGroup, NavLink, Sidebar, SkipLink } from "../../../components/index.js";
import { DocumentList } from "./DocumentList.js";
import { DocumentDetail } from "./DocumentDetail.js";
import { DocumentForm } from "./DocumentForm.js";
import { Trash } from "./Trash.js";
import { useRoute, type Route } from "./router.js";
import { useTheme } from "./theme.js";

// メニューの定義は1か所に置き、Header の nav（768px未満のドロワー）と Sidebar（768px以上の区画）に同じものを渡す（NAVIGATION-005）
function NavItems({ route }: { route: string }) {
  return (
    <>
      {/* 詳細の画面でも、所属する項目を選択状態にする */}
      <NavLink href="#/documents" current={route.startsWith("/documents")}>ドキュメント</NavLink>
      <NavLink href="#/trash" current={route === "/trash"}>ゴミ箱</NavLink>
      {/* 今いる画面の項目を含むグループは、開いておく */}
      <NavGroup label="設定" defaultOpen={route.startsWith("/settings")}>
        <NavLink href="#/settings/workspace" current={route === "/settings/workspace"}>ワークスペース</NavLink>
        <NavLink href="#/settings/account" current={route === "/settings/account"}>アカウント</NavLink>
      </NavGroup>
    </>
  );
}

export function App() {
  const { path, params } = useRoute();
  const { dark, toggle: toggleTheme } = useTheme();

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
      <Header brand="Plain Docs" nav={<NavItems route={path} />}>
        <Button variant="ghost" size="icon" aria-label={dark ? "ライトモードにする" : "ダークモードにする"} onClick={toggleTheme}>
          {dark ? <SunIcon aria-hidden="true" className="size-4" /> : <MoonIcon aria-hidden="true" className="size-4" />}
        </Button>
        <Button variant="ghost" size="icon" aria-label="通知"><BellIcon aria-hidden="true" className="size-4" /></Button>
      </Header>
      <div className="flex">
        {/* 768px未満のメニューは Header のドロワーに任せるので、open と onClose は渡さない（COMPONENTS-051） */}
        <Sidebar belowHeader>
          <NavItems route={path} />
        </Sidebar>
        {/* tabIndex={-1} で、本文へ移動のリンクからフォーカスを受けられるようにする。枠は、操作できる要素ではないので出さない */}
        <main id="main" tabIndex={-1} className="@container min-w-0 flex-1 p-4 outline-none md:p-6">
          {screen({ path, params })}
        </main>
      </div>
    </>
  );
}

// # の後ろの path から画面を選ぶ。
// /documents（一覧）、/documents/new（作成）、/documents/42（詳細）、/documents/42/edit（編集）、/trash（ゴミ箱）
function screen({ path, params }: Route): ReactNode {
  if (path === "/documents") return <DocumentList params={params} />;
  // 画面どうしを移ったときに、入力欄の状態を持ち越さない
  if (path === "/documents/new") return <DocumentForm key="new" />;
  const edit = path.match(/^\/documents\/(\d+)\/edit$/);
  if (edit) return <DocumentForm key={`edit-${edit[1]}`} id={Number(edit[1])} />;
  const detail = path.match(/^\/documents\/(\d+)$/);
  if (detail) return <DocumentDetail key={detail[1]} id={Number(detail[1])} />;
  if (path === "/trash") return <Trash />;
  return <NotReady />;
}

function NotReady() {
  return (
    <section className="space-y-2">
      <h1 className="text-2xl font-semibold leading-normal">この画面の見本は、まだありません</h1>
      <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">見本のページは、ドキュメントの一覧、詳細、作成と編集、ゴミ箱から作っています。</p>
    </section>
  );
}
