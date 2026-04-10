/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_PATH: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

interface FlutterBridge {
  postMessage(message: string): void;
}

declare global {
  interface Window {
    /** Present when running inside the Tauri webview (used to choose invoke vs FlutterBridge). */
    __TAURI_INTERNALS__?: unknown;
    FlutterBridge?: FlutterBridge;
    fzapp?: {
      VITE_API_PATH: string;
      VITE_WS_HOST: string;
      VITE_APP_ASSETS: string;
    };
  }
}

export {};
