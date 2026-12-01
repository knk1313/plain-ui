import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App.js";
import "./styles.css";

// サイトのルートには、以前は Storybook を置いていた。そのころの「?path=/story/<id>」付きのリンクで開かれたら、
// 同じクエリのまま、今の Storybook（storybook/）へ送る。ルートで開かれたときだけ送り、送った先で繰り返さない
const base = import.meta.env.BASE_URL;
if (location.pathname === base && new URLSearchParams(location.search).has("path")) {
  location.replace(`${base}storybook/${location.search}${location.hash}`);
} else {
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
