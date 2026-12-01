import { useEffect, useState } from "react";

// URL の # の後ろで画面を切り替える（#/documents?page=2、#/documents/42）。
// 一覧の状態は、# の後ろのクエリに持つ（docs/list/paging.md の「一覧の状態とURL」）

export interface Route {
  /** # の後ろの、? より前（/documents/42） */
  path: string;
  /** # の後ろの、? より後ろ */
  params: URLSearchParams;
}

// history.replaceState は hashchange を起こさないので、置き換えたことを画面に知らせる
const replaceEvent = "document-manager:replace";

function read(): string {
  return location.hash.slice(1) || "/documents";
}

export function useRoute(): Route {
  const [hash, setHash] = useState(read);
  useEffect(() => {
    const onChange = () => setHash(read());
    addEventListener("hashchange", onChange);
    addEventListener(replaceEvent, onChange);
    return () => {
      removeEventListener("hashchange", onChange);
      removeEventListener(replaceEvent, onChange);
    };
  }, []);
  const [path, query = ""] = hash.split("?");
  return { path, params: new URLSearchParams(query) };
}

/**
 * 画面を移る。to は # の後ろ（/documents?page=2）。
 * replace のときは履歴に足さず、今の URL を置き換える（検索の語を変えたとき、docs/list/search.md の LIST-005）
 */
export function navigate(to: string, { replace = false }: { replace?: boolean } = {}) {
  if (!replace) {
    location.hash = to;
    return;
  }
  history.replaceState(history.state, "", `${location.pathname}${location.search}#${to}`);
  dispatchEvent(new Event(replaceEvent));
}

/** 画面の中身を消した後に、フォーカスを本文へ移す（押したボタンが消えて、フォーカスが body に落ちないようにする） */
export function focusMain() {
  requestAnimationFrame(() => {
    const active = document.activeElement;
    if (!active || active === document.body || !active.isConnected) document.getElementById("main")?.focus();
  });
}
