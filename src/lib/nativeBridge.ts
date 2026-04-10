import { invoke } from "@tauri-apps/api/core";

export function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

/** Same contract as Flutter WebView `FlutterBridge.postMessage`: factory tag, relay commands, AllOff. */
export async function postNativeMessage(message: string): Promise<void> {
  if (isTauriRuntime()) {
    try {
      await invoke("native_bridge", { message });
      return;
    } catch (e) {
      console.error("[native_bridge]", e);
    }
  }
  window.FlutterBridge?.postMessage(message);
}
