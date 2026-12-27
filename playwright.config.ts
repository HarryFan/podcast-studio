import { defineConfig, devices } from '@playwright/test'

const apps = [
  { name: 'shell', port: 5010 },
  { name: 'fact-check', port: 5001 },
  { name: 'script', port: 5002 },
  { name: 'prompter', port: 5003 },
]

/** 測的是正式建置的結果，所以要先跑 build:localhost。pnpm test:e2e 會一起做。 */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: 'http://localhost:5010',
    trace: 'retain-on-failure',
  },
  // 不沿用已經開著的伺服器，不然可能會測到開發模式。
  webServer: apps.map(({ name, port }) => ({
    command: `pnpm --dir apps/${name} preview`,
    url: `http://localhost:${port}`,
    reuseExistingServer: false,
  })),
})
