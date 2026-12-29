import type { StepId } from '@podcast-studio/contracts'

/** 沒有網址的步驟會顯示載入失敗。 */
export type RemoteEntries = Partial<Record<StepId, string>>

const local: RemoteEntries = {
  'fact-check': 'http://localhost:5001/remoteEntry.js',
  script: 'http://localhost:5002/remoteEntry.js',
  prompter: 'http://localhost:5003/remoteEntry.js',
}

/**
 * 建好 Vercel 專案後填上正式網址。網址不是機密，所以直接放進版控。
 * 還沒建立的專案先不要填：主站會執行那個網址的程式，猜錯就可能載入別人的網站。
 */
const production: RemoteEntries | null = {
  'fact-check': 'https://podcast-studio-fact-check.vercel.app/remoteEntry.js',
  script: 'https://podcast-studio-script.vercel.app/remoteEntry.js',
  prompter: 'https://podcast-studio-prompter-ruddy.vercel.app/remoteEntry.js',
}

export function getRemoteEntries(target: 'local' | 'production'): RemoteEntries {
  const entries = target === 'local' ? local : production
  if (!entries) throw new Error('remotes.config.ts 還沒有填正式網址。本機請改用 pnpm build:localhost。')
  return entries
}
