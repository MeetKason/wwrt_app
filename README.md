# tauri_wwrt_app

气象预警发布终端（WWRT）桌面 / Android 壳应用：**Tauri 2** + **React 19** + **TypeScript** + **Vite 7**。前端包含横向预警大屏等页面；接口与静态资源地址由启动时加载的 `public/config/fzapp.json` 注入（与参考项目的 `loadConfig` + `initConfigApi` 流程一致）。

## 环境要求

- **Node.js**（建议 LTS）与 **npm**
- **Rust**：`rustup` 安装，`stable` 工具链（Tauri 2 依赖较新的 `rustc` / Cargo，建议执行 `rustup update stable`）
- **桌面端**：随 Tauri 官方文档安装各平台依赖（macOS / Windows / Linux）
- **Android 打包（可选）**：Android SDK、NDK、`JAVA_HOME`、`ANDROID_HOME`（或 `ANDROID_SDK_ROOT`）；首次需 `npx tauri android init`（本仓库已含 `src-tauri/gen/android` 时可跳过，除非修改了 `identifier`）

## 安装依赖

```bash
npm install
```

## 运行指令

### 仅前端（浏览器，不启 Rust）

```bash
npm run dev
```

默认开发服务器：<http://127.0.0.1:1420>（与 Tauri 配置中的 `devUrl` 一致）。

### 桌面端：Tauri 开发模式（WebView + Rust）

```bash
npm run tauri dev
```

会执行 `beforeDevCommand`（`npm run dev`），再拉起 Tauri 窗口。

### 真机 / 模拟器：Android 开发

```bash
npm run android:dev
```

需已配置 Android 工具链并完成 `tauri android init`。

### 预览生产构建的前端（无 Tauri）

```bash
npm run build
npm run preview
```

## 打包指令

### 前端静态资源（`dist/`）

```bash
npm run build
```

产物含 `index.html`、`assets/*`，以及根目录 **`service-worker.js`**（Workbox 视频/图片缓存）。

### 桌面安装包（Tauri bundle）

```bash
npm run tauri build
```

按当前系统生成对应格式（如 macOS `.app`/`.dmg`、Windows `.msi`/`.exe`、Linux 等，见 `src-tauri/tauri.conf.json` 中 `bundle`）。

### Android：APK / AAB

```bash
# 建议先更新工具链
rustup update stable

npm run android:build
```

典型输出路径：

- **APK（未签名）**：`src-tauri/gen/android/app/build/outputs/apk/universal/release/app-universal-release-unsigned.apk`
- **AAB**：`src-tauri/gen/android/app/build/outputs/bundle/universalRelease/app-universal-release.aab`

上架或分发前需按 Android 流程完成签名。若修改了 `src-tauri/tauri.conf.json` 中的 **`identifier`**，通常需要删除 `src-tauri/gen/android` 后重新执行 `CI=1 npx tauri android init --ci`。

## 本地环境 vs 正式环境

接口与资源基址**不硬编码在业务代码里**，而是由 **`public/config/fzapp.json`** 在应用启动时拉取并写入 `window.fzapp`，随后在 `initConfigApi()` 中设置 `API_PATH`、`WS_HOST`、`VITE_APP_ASSETS` 等（见 `src/utils/configLoader.ts`、`src/services/index.ts`）。

示例字段：

| 字段 | 含义 |
|------|------|
| `VITE_API_PATH` | 后端 API 根地址（如 `https://gf4.zsvisual.cn` 或内网 IP） |
| `VITE_WS_HOST` | WebSocket 主机（若业务使用） |
| `VITE_APP_ASSETS` | 静态资源 / 样式 CDN 基址（历史命名，变量名为 `WS_PORT`） |

**切换环境**：为不同部署准备不同的 `fzapp.json`，在构建前替换 `public/config/fzapp.json`，或部署到服务器后只替换站点上的 `/config/fzapp.json`（需保证打包产物能访问到该路径）。

可选：在根目录配置 **`.env`** / **`.env.production`** 中的 `VITE_API_PATH` 等，作为未加载到 `window.fzapp` 时的回退（见 `initConfigApi`）。

当前仓库内的 `public/config/fzapp.json` 仅为示例；**正式线**请改为业务约定的正式域名与 HTTPS 地址，**本地/测试**可指向测试服或本地网关。

## 推荐 IDE

- [VS Code](https://code.visualstudio.com/) + [Tauri](https://marketplace.visualstudio.com/items?itemName=tauri-apps.tauri-vscode) + [rust-analyzer](https://marketplace.visualstudio.com/items?itemName=rust-lang.rust-analyzer)

## 其他说明

- **应用 ID（Android）**：`com.kason.wwrt`（`src-tauri/tauri.conf.json` → `identifier`）。
- **原生串口 / 继电器**：桌面 Linux 等由 Rust `native_bridge` + `serialport` 处理 YJJ-1/YJJ-2；Android 上当前为占位实现，真机 GPIO/串口需接 Kotlin 插件或 JNI（与历史 Flutter `MainActivity` 方案类似）。
