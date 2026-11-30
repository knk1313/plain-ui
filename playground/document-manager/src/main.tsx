import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ToastProvider } from "../../../components/index.js";
import { App } from "./App.js";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ToastProvider>
      <App />
    </ToastProvider>
  </StrictMode>,
);
