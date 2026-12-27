import { federation } from '@module-federation/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import { sharedPackages } from '../../config/federation-shared.ts'
import { getRemoteEntries } from './remotes.config.ts'

const PORT = 5010

export default defineConfig(({ command, mode }) => {
  const target = command === 'build' && mode !== 'localhost' ? 'production' : 'local'

  return {
    plugins: [
      vue(),
      // 子站在執行時才註冊，這樣載入失敗後可以換網址重新註冊再試一次。
      federation({ name: 'shell', shared: sharedPackages, dts: false }),
    ],
    define: { __REMOTE_ENTRIES__: JSON.stringify(getRemoteEntries(target)) },
    server: { port: PORT, strictPort: true, origin: `http://localhost:${PORT}` },
    preview: { port: PORT, strictPort: true },
    build: { target: 'es2023' },
  }
})
