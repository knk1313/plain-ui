import { useEffect, useState } from "react";

// URL の # の後ろで画面を切り替える（#/dashboard/money、#/profile/person?tab=tasks）。
// Storybook のストーリーは、parameters の hash で開く画面を決める

export interface Route {
  /** # の後ろの、? より前（/dashboard/money） */
  path: string;
  /** # の後ろの、? より後ろ */
  params: URLSearchParams;
}

function read(): string {
  return location.hash.slice(1) || "/dashboard/home";
}

export function useRoute(): Route {
  const [hash, setHash] = useState(read);
  useEffect(() => {
    const onChange = () => setHash(read());
    addEventListener("hashchange", onChange);
    return () => removeEventListener("hashchange", onChange);
  }, []);
  const [path, query = ""] = hash.split("?");
  return { path, params: new URLSearchParams(query) };
}

/**
 * 今の URL を置き換えて画面の状態を変える（タブの切り替え）。履歴に積まない（docs/components/tabs.md）。
 * replaceState は hashchange を起こさないので、hashchange を自分で送って画面に知らせる
 */
export function replaceRoute(to: string) {
  history.replaceState(history.state, "", `${location.pathname}${location.search}#${to}`);
  dispatchEvent(new HashChangeEvent("hashchange"));
}
