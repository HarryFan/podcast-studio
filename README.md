# podcast-studio

A small micro-frontend app for preparing podcast episodes, built with Vue 3, Vite and Module Federation.

一個準備 Podcast 單集的小工具，用微前端架構拆成一個主站和三個子站：

| App | 說明 | 開發 port |
|---|---|---|
| `apps/shell` | 主站：集數列表、單集工作台、載入子站 | 5000 |
| `apps/fact-check` | 子站：新聞事實查核 | 5001 |
| `apps/script` | 子站：口播稿 | 5002 |
| `apps/prompter` | 子站：提詞機 | 5003 |
| `packages/contracts` | 主站與子站共用的型別和契約版本 | — |

## 技術

- Vue 3 + TypeScript + Vite
- Module Federation（`@module-federation/vite`）
- Pinia、Vue Router
- pnpm workspaces

## 開發

```bash
pnpm install
pnpm dev        # 同時啟動主站和三個子站
```

打開 http://localhost:5000 。

## 文件

- [規格書](docs/specs/2026-12-27-podcast-studio.md)

## License

MIT
