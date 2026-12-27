import { federation } from '@module-federation/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import { sharedPackages } from '../../config/federation-shared.ts'

const PORT = 5001

export default defineConfig({
  // 用相對路徑，被主站載入時才會從這個子站的網址抓檔案，不是從主站抓。
  base: './',
  plugins: [
    vue(),
    federation({
      name: 'fact_check',
      filename: 'remoteEntry.js',
      exposes: { './routes': './src/routes.ts' },
      shared: sharedPackages,
      dts: false,
    }),
  ],
  server: { port: PORT, strictPort: true, origin: `http://localhost:${PORT}` },
  preview: { port: PORT, strictPort: true },
  build: { target: 'es2023' },
})
