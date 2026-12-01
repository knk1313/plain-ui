import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App.js";
import "./styles.css";

// 画面の見本を、Storybook の外で単独に開く。画面は URL の # の後ろで切り替える（router.ts）。
// モードは OS の設定に従う。?theme=dark か ?theme=light で、モードを決めて開ける（スクリーンショットで使う）
const theme = new URLSearchParams(location.search).get("theme");
if (theme === "dark" || theme === "light") document.documentElement.dataset.theme = theme;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
