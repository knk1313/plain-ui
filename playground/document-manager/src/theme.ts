import { useEffect, useSyncExternalStore } from "react";

// 見本のページのモード。ルートの data-theme（付いていなければOSの設定）から、今ダークかを読む。
// Storybook のツールバーのように、見本の外から data-theme を変えたときも、モードを切り替えるボタンの表示を追いかける

const media = () => matchMedia("(prefers-color-scheme: dark)");

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  const query = media();
  query.addEventListener("change", onChange);
  return () => {
    observer.disconnect();
    query.removeEventListener("change", onChange);
  };
}

function readDark(): boolean {
  const theme = document.documentElement.dataset.theme;
  return theme ? theme === "dark" : media().matches;
}

/**
 * 今ダークかと、モードを切り替える関数を返す。
 * 最初はOSの設定に従う（data-theme を付けない）。?theme=dark か ?theme=light で、モードを決めて開ける
 */
export function useTheme(): { dark: boolean; toggle: () => void } {
  useEffect(() => {
    const theme = new URLSearchParams(location.search).get("theme");
    if (theme === "dark" || theme === "light") document.documentElement.dataset.theme = theme;
  }, []);
  const dark = useSyncExternalStore(subscribe, readDark);
  return { dark, toggle: () => (document.documentElement.dataset.theme = dark ? "light" : "dark") };
}
