import { useEffect, useState } from "react";
import { BellIcon, MoonIcon, SunIcon } from "lucide-react";
import { Button, Header, NavGroup, NavLink } from "../../components/index.js";
import { DocumentList } from "./DocumentList.js";
import { DocumentDetail } from "./DocumentDetail.js";

// URL の # の後ろで画面を切り替える（#/documents、#/documents/42）
function useRoute(): string {
  const [hash, setHash] = useState(location.hash || "#/documents");
  useEffect(() => {
    const onChange = () => setHash(location.hash || "#/documents");
    addEventListener("hashchange", onChange);
    return () => removeEventListener("hashchange", onChange);
  }, []);
  return hash.slice(1);
}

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
  const route = useRoute();
  // ?theme=dark で、ダークモードから開ける（見た目の確認用）
  const [dark, setDark] = useState(() => new URLSearchParams(location.search).get("theme") === "dark");
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);

  const detail = route.match(/^\/documents\/(\d+)$/);
  return (
    <>
      <Header brand="Plain Docs" nav={<Nav route={route} />}>
        <Button variant="ghost" size="icon" aria-label={dark ? "ライトモードにする" : "ダークモードにする"} onClick={() => setDark(d => !d)}>
          {dark ? <SunIcon aria-hidden="true" className="size-4" /> : <MoonIcon aria-hidden="true" className="size-4" />}
        </Button>
        <Button variant="ghost" size="icon" aria-label="通知"><BellIcon aria-hidden="true" className="size-4" /></Button>
      </Header>
      <div className="flex">
        <nav aria-label="メニュー" className="sticky top-14 hidden w-60 shrink-0 self-start p-4 md:block">
          <Nav route={route} />
        </nav>
        <main className="@container min-w-0 flex-1 p-4 md:p-6">
          {detail ? <DocumentDetail id={Number(detail[1])} /> : route.startsWith("/documents") ? <DocumentList /> : <NotReady />}
        </main>
      </div>
    </>
  );
}

function NotReady() {
  return (
    <section className="space-y-2">
      <h1 className="text-2xl font-semibold leading-normal">この画面の見本は、まだありません</h1>
      <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">見本のページは、ドキュメントの一覧と詳細から作っています。</p>
    </section>
  );
}
