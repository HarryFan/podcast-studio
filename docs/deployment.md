# 部署到 Vercel

每個 app 是一個獨立的 Vercel 專案，都連到同一個 GitHub repo。標頭和路由寫在各 app 的 `vercel.json`。

先部署子站，再部署主站，因為主站建置時需要子站的正式網址。

## 1. 部署子站

1. 在 Vercel 選 **Add New → Project**，匯入這個 repo。
2. **Root Directory** 選 `apps/fact-check`。
3. Framework 應該會顯示 Vite，其他欄位保留預設，不需要環境變數。
4. 部署完成後，到專案的 **Domains** 複製正式網址。不要用每次部署產生的那種帶亂碼的網址，那種網址預設要登入才看得到。

打開正式網址，應該會看到「單獨執行，使用 mock 資料」和三則新聞。

## 2. 填上子站網址

在 `apps/shell/remotes.config.ts` 的 `production` 填入子站的正式網址，結尾加上 `/remoteEntry.js`：

```ts
const production: RemoteEntries | null = {
  'fact-check': 'https://<子站網址>/remoteEntry.js',
}
```

還沒部署的子站先不要填，主站會顯示載入失敗。不要填還不屬於自己的網址，因為主站會執行那個網址的程式。

commit 並 push。

## 3. 部署主站

同樣匯入這個 repo，**Root Directory** 選 `apps/shell`，其他保留預設。

`production` 還是 `null` 時，主站會建置失敗，這是故意的。

## 4. 檢查

- 直接打開 `https://<主站網址>/episodes/demo-02/fact-check`，看得到三則新聞。
- 檢查子站的標頭：

```bash
curl -sI https://<子站網址>/remoteEntry.js | grep -iE 'cache-control|access-control'
```

應該看到 `max-age=0, must-revalidate` 和 `access-control-allow-origin: *`。

## 哪些改動會重新部署

Vercel 會跳過沒有改到的專案，不用另外設定。

| 改了什麼 | 重新部署 |
|---|---|
| 只改 `apps/fact-check` | 只有事實查核 |
| `packages/contracts` | 所有 app |
| workspace 以外的檔案，例如 `config/`、`docs/`、`README.md` | 所有 app |

升級契約的次版號時，主站要先上線，再部署子站。
