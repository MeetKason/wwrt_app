import axios from "axios";
import queryString from "query-string";

export let API_PATH = (import.meta.env.VITE_API_PATH as string) || "";
export let WS_HOST = "";
/** Static / CDN base from fzapp (historical name in reference project). */
export let WS_PORT = "";

export const setApiPath = (path: string) => {
  API_PATH = path;
};

/** Apply `window.fzapp` from `/config/fzapp.json` (fallback: `import.meta.env.VITE_API_PATH`). */
export function initConfigApi() {
  const fz = window.fzapp;
  if (fz?.VITE_API_PATH) {
    API_PATH = fz.VITE_API_PATH.replace(/\/$/, "");
  } else if (import.meta.env.VITE_API_PATH) {
    API_PATH = String(import.meta.env.VITE_API_PATH).replace(/\/$/, "");
  }
  WS_HOST = fz?.VITE_WS_HOST ?? "";
  WS_PORT = fz?.VITE_APP_ASSETS ?? "";
}

axios.defaults.withCredentials = true;

axios.interceptors.request.use((config) => {
  const headers = (config.headers ?? {}) as Record<string, string>;
  headers["Device"] = "yjj";
  config.headers = headers as typeof config.headers;
  return config;
});

axios.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const status = error?.response?.status;
    if (status === 401) {
      try {
        const raw = localStorage.getItem("config");
        const config = raw ? JSON.parse(raw) : null;
        if (config && !config?.needlogin?.data) {
          setTimeout(() => window.location.reload(), 5000);
        } else {
          window.location.href = "/login";
        }
      } catch {
        /* ignore */
      }
    }
    return Promise.reject(error);
  }
);

export const getConfigService = async (payload: Record<string, unknown>) => {
  const qs = queryString.stringify(payload);
  return axios.get(`${API_PATH}/v1/fz/configs${qs ? `?${qs}` : ""}`);
};
