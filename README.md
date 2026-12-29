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

線上版：https://podcast-studio-blush.vercel.app ，不用登入，打開就有三集示範資料。右上角的「容錯示範」可以模擬子站載入失敗或版本不合。

三個子站也能單獨打開：[事實查核](https://podcast-studio-fact-check.vercel.app)、[口播稿](https://podcast-studio-script.vercel.app)、[提詞機](https://podcast-studio-prompter-ruddy.vercel.app)。

## 技術

- Vue 3 + TypeScript + Vite
- Module Federation（`@module-federation/vite`）
- Pinia、Vue Router
- pnpm workspaces

## 開發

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

## 首次載入

2026-12-30 在線上版量的，沒有快取，每頁量 7 次取中位數。

| 頁面 | 傳輸大小 | 看到內容的時間 |
|---|---|---|
| 集數列表 | 472 KB | 0.4 秒 |
| 事實查核 | 526 KB | 0.9 秒 |
| 口播稿 | 522 KB | 0.5 秒 |
| 提詞機 | 522 KB | 0.9 秒 |

主站佔 472 KB，每個子站再多 50 KB 左右。用桌機版 Chromium 量，連到 Vercel 的香港節點，沒有限速，手機或較慢的網路會更久。

## 已知限制

- 資料只存在自己的瀏覽器，換裝置或清除瀏覽器資料就看不到了。
- 事實查核的建議是寫好的示範資料，不會真的去查。
- 集數固定三集，不能新增；新聞和稿子可以改，也可以一鍵還原。
- 自動測試只跑 Chromium，Safari、Firefox 和 Edge 還沒測過。
- 子站畫面出錯時，主站會攔下來；計時器或背景工作出錯時，只會寫到 console。

## 文件

- [規格書](docs/specs/2026-12-27-podcast-studio.md)

## License

MIT
