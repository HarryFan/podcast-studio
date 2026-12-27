# podcast-studio

A small micro-frontend app for preparing podcast episodes, built with Vue 3, Vite and Module Federation.

一個準備 Podcast 單集的小工具，用微前端架構拆成一個主站和三個子站：

| App | 說明 | 開發 port |
|---|---|---|
| `apps/shell` | 主站：集數列表、單集工作台、載入子站 | 5010 |
| `apps/fact-check` | 子站：新聞事實查核 | 5001 |
| `apps/script` | 子站：口播稿 | 5002 |
| `apps/prompter` | 子站：提詞機 | 5003 |
| `packages/contracts` | 主站與子站共用的型別和契約版本 | — |

線上版：[主站](https://podcast-studio-blush.vercel.app)、[事實查核單獨執行](https://podcast-studio-fact-check.vercel.app)

## 技術

- Vue 3 + TypeScript + Vite
- Module Federation（`@module-federation/vite`）
- Pinia、Vue Router
- pnpm workspaces

## 開發

專案還在開發中。三個子站都能在本機執行，線上目前只部署了主站和事實查核。進度看規格書最後的任務清單。

需要 Node 24 和 pnpm。

```bash
nvm use
pnpm install
pnpm dev        # 同時啟動主站和所有子站
```

打開 http://localhost:5010 。子站也可以單獨打開，例如 http://localhost:5001 ，會使用 mock 資料。

其他指令：

```bash
pnpm typecheck
pnpm test
pnpm check:rules       # 檢查微前端規則，例如 store 前綴、子站界線
pnpm test:e2e          # 正式建置後，用 Chromium 走完整個流程
pnpm build:localhost   # 正式建置，但子站網址指向本機
pnpm preview           # 預覽上面的建置結果
```

第一次跑 `pnpm test:e2e` 前，先用 `pnpm exec playwright install chromium` 安裝瀏覽器。它會自己啟動四個 app，跑之前要先關掉 `pnpm dev`。

部署方式看 [docs/deployment.md](docs/deployment.md)。

## 文件

- [規格書](docs/specs/2026-12-27-podcast-studio.md)

## License

MIT
