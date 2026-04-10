export interface FzAppConfig {
  VITE_API_PATH: string;
  VITE_WS_HOST: string;
  VITE_APP_ASSETS: string;
  [key: string]: unknown;
}

let configPromise: Promise<FzAppConfig> | null = null;

export function loadConfig(): Promise<FzAppConfig> {
  if (!configPromise) {
    configPromise = fetch("/config/fzapp.json")
      .then((response) => {
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        return response.json() as Promise<FzAppConfig>;
      })
      .then((data) => {
        (window as Window & { fzapp?: FzAppConfig }).fzapp = data;
        return data;
      });
  }
  return configPromise;
}
