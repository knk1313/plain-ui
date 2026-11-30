import { useEffect, useState, type ReactNode } from "react";
import { BellIcon, MoonIcon, SunIcon } from "lucide-react";
import { Button, Header, NavGroup, NavLink, SkipLink } from "../../../components/index.js";
import { DocumentList } from "./DocumentList.js";
import { DocumentDetail } from "./DocumentDetail.js";
import { DocumentForm } from "./DocumentForm.js";
import { Trash } from "./Trash.js";
import { useRoute, type Route } from "./router.js";

function Nav({ route }: { route: string }) {
  return (
    <div className="space-y-1">
      {/* 詳細の画面でも、所属する項目を選択状態にする */}
      <NavLink href="#/documents" current={route.startsWith("/documents")}>ドキュメント</NavLink>
      <NavLink href="#/trash" current={route === "/trash"}>ゴミ箱</NavLink>
      <NavGroup label="設定">
        <NavLink href="#/settings/workspace" current={route === "/settings/workspace"}>ワークスペース</NavLink>
        <NavLink href="#/settings/account" current={route === "/settings/account"}>アカウント</NavLink>
      </NavGroup>
    </div>
  );
}

export function App() {
  const { path, params } = useRoute();
  // 最初はOSの設定に従う（data-theme を付けない）。?theme=dark か ?theme=light で、モードを決めて開ける
  const [theme, setTheme] = useState<"light" | "dark" | null>(() => {
    const t = new URLSearchParams(location.search).get("theme");
    return t === "dark" || t === "light" ? t : null;
  });
  useEffect(() => {
    if (theme) document.documentElement.dataset.theme = theme;
  }, [theme]);
  const dark = theme ? theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;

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
      <Header brand="Plain Docs" nav={<Nav route={path} />}>
        <Button variant="ghost" size="icon" aria-label={dark ? "ライトモードにする" : "ダークモードにする"} onClick={() => setTheme(dark ? "light" : "dark")}>
          {dark ? <SunIcon aria-hidden="true" className="size-4" /> : <MoonIcon aria-hidden="true" className="size-4" />}
        </Button>
        <Button variant="ghost" size="icon" aria-label="通知"><BellIcon aria-hidden="true" className="size-4" /></Button>
      </Header>
      <div className="flex">
        <nav aria-label="メニュー" className="sticky top-14 hidden w-60 shrink-0 self-start p-4 md:block">
          <Nav route={path} />
        </nav>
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
