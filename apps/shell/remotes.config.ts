import type { StepId } from '@podcast-studio/contracts'

type RemoteEntries = Record<StepId, string>

const local: RemoteEntries = {
  'fact-check': 'http://localhost:5001/remoteEntry.js',
  script: 'http://localhost:5002/remoteEntry.js',
  prompter: 'http://localhost:5003/remoteEntry.js',
}

/** 建好 Vercel 專案後填上正式網址。網址不是機密，所以直接放進版控。 */
const production: RemoteEntries | null = null

export function getRemoteEntries(target: 'local' | 'production'): RemoteEntries {
  const entries = target === 'local' ? local : production
  if (!entries) throw new Error('remotes.config.ts 還沒有填正式網址。本機請改用 pnpm build:localhost。')
  return entries
}
