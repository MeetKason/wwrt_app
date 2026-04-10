import React from "react";
import ReactDOM from "react-dom/client";
import "@/services";
import { initConfigApi } from "@/services";
import { loadConfig } from "@/utils/configLoader";
import App from "./App";

const rootEl = document.getElementById("root") as HTMLElement;
const root = ReactDOM.createRoot(rootEl);

function renderApp() {
  initConfigApi();
  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}

function registerVideoServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  window.addEventListener("load", () => {
    const swUrl = import.meta.env.DEV
      ? `${window.location.origin}/src/utils/service-worker.ts`
      : new URL("service-worker.js", window.location.href).href;
    const scope = new URL(import.meta.env.BASE_URL, window.location.href).href;
    navigator.serviceWorker
      .register(swUrl, {
        type: "module",
        scope,
      })
      .then((reg) => {
        console.log("Service worker registered:", reg.scope);
      })
      .catch((err) => {
        console.warn("Service worker registration failed:", err);
      });
  });
}

loadConfig()
  .catch((err) => {
    console.error("Failed to load /config/fzapp.json:", err);
  })
  .finally(() => {
    renderApp();
    registerVideoServiceWorker();
  });
