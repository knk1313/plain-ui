import { useEffect, useSyncExternalStore } from "react";

// ランディングページのモードとアクセントの色。ルートの data-theme（付いていなければOSの設定）と data-accent から読む。
// ?theme=dark か ?theme=light でモードを、?accent=blue のようにアクセントの色を決めて開ける（スクリーンショットで使う）

/** 選べるアクセントの色。mono は data-accent を付けない（docs/color/foundation.md の「アクセント」） */
export const accents = [
  { value: "mono", label: "白黒" },
  { value: "blue", label: "ブルー" },
  { value: "purple", label: "パープル" },
  { value: "green", label: "グリーン" },
  { value: "red", label: "レッド" },
  { value: "orange", label: "オレンジ" },
] as const;

export type Accent = (typeof accents)[number]["value"];

const media = () => matchMedia("(prefers-color-scheme: dark)");
const isAccent = (value: string | null | undefined): value is Accent => accents.some(accent => accent.value === value);

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-accent"] });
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

function readAccent(): Accent {
  const accent = document.documentElement.dataset.accent;
  return isAccent(accent) ? accent : "mono";
}

function writeAccent(accent: Accent) {
  if (accent === "mono") delete document.documentElement.dataset.accent;
  else document.documentElement.dataset.accent = accent;
}

/**
 * 今ダークかとアクセントの色、それぞれを切り替える関数を返す。
 * 最初のモードはOSの設定に従う（data-theme を付けない）。切り替えたら data-theme を付ける
 */
export function useAppearance(): {
  dark: boolean;
  setDark: (dark: boolean) => void;
  accent: Accent;
  setAccent: (accent: Accent) => void;
} {
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const theme = params.get("theme");
    if (theme === "dark" || theme === "light") document.documentElement.dataset.theme = theme;
    const accent = params.get("accent");
    if (isAccent(accent)) writeAccent(accent);
  }, []);
  const dark = useSyncExternalStore(subscribe, readDark);
  const accent = useSyncExternalStore(subscribe, readAccent);
  return {
    dark,
    setDark: next => (document.documentElement.dataset.theme = next ? "dark" : "light"),
    accent,
    setAccent: writeAccent,
  };
}
