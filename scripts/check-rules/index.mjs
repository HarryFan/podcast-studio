// 檢查規格書的 R-25、R-26、R-27、R-30。用法：pnpm check:rules
import { existsSync, globSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { sharedPackages } from '../../config/federation-shared.ts'
import {
  checkFederationConfig,
  checkPackageJson,
  checkSharedPackages,
  checkSource,
} from './rules.ts'

const APPS = ['shell', 'fact-check', 'script', 'prompter']

process.chdir(join(import.meta.dirname, '../..'))

const read = (path) => ({ path, code: readFileSync(path, 'utf8') })
const apps = [...new Set([...APPS, ...globSync('apps/*').map((path) => path.split('/')[1])])].filter(
  (app) => APPS.includes(app) || existsSync(`apps/${app}/package.json`),
)

const violations = checkSharedPackages(sharedPackages)
let fileCount = 0

for (const app of apps) {
  violations.push(...checkFederationConfig(read(`apps/${app}/vite.config.ts`)))
  violations.push(...checkPackageJson(read(`apps/${app}/package.json`)))

  const files = globSync([`apps/${app}/*.{ts,mts,js,mjs}`, `apps/${app}/src/**/*.{ts,mts,js,mjs,vue}`])
    // 測試不會打包進子站，不用守這些界線。
    .filter((path) => !/\.test\.\w+$/.test(path))
  if (files.length === 0) throw new Error(`apps/${app} 沒有找到程式，檢查沒有真的執行`)
  fileCount += files.length
  for (const path of files) violations.push(...checkSource(read(path)))
}

for (const { path, line, rule, message } of violations) {
  console.error(`${path}${line ? `:${line}` : ''}  ${rule}  ${message}`)
}
if (violations.length > 0) {
  console.error(`\n有 ${violations.length} 個地方不符合規則。`)
  process.exitCode = 1
} else {
  console.log(`檢查了 ${apps.length} 個 app、${fileCount} 個檔案，都符合規則。`)
}
