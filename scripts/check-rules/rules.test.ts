import { describe, expect, test } from 'vitest'
import { sharedPackages } from '../../config/federation-shared'
import {
  checkFederationConfig,
  checkPackageJson,
  checkSharedPackages,
  checkSource,
} from './rules'

const check = (code: string, path = 'apps/script/src/example.ts') =>
  checkSource({ path, code }).map(({ rule }) => rule)

describe('R-25 共用套件', () => {
  test('四個都是 singleton 才通過', () => {
    expect(checkSharedPackages(sharedPackages)).toEqual([])
    const { pinia: _, ...missing } = sharedPackages
    expect(checkSharedPackages(missing)).toMatchObject([{ message: 'pinia 要設成 singleton' }])
    expect(checkSharedPackages({ ...sharedPackages, vue: { singleton: false } })).toHaveLength(1)
    expect(checkSharedPackages({ ...sharedPackages, vue: {} })).toHaveLength(1)
  })

  const importLine = "import { sharedPackages } from '../../config/federation-shared.ts'\n"
  const checkConfig = (code: string) =>
    checkFederationConfig({ path: 'apps/script/vite.config.ts', code }).length

  test('每個 app 都要直接用共用設定', () => {
    expect(checkConfig(`${importLine}federation({ name: 'a', shared: sharedPackages })`)).toBe(0)
  })

  test.each([
    ['沒有 shared', `${importLine}federation({ name: 'a' })`],
    ['自己寫一份', `${importLine}federation({ shared: { vue: { singleton: true } } })`],
    ['展開後可能被蓋掉', `${importLine}federation({ shared: sharedPackages, ...others })`],
    ['同名但不是共用設定', 'const sharedPackages = {}\nfederation({ shared: sharedPackages })'],
    ['沒有用 federation', importLine],
  ])('%s：失敗', (_name, code) => {
    expect(checkConfig(code)).toBe(1)
  })
})

describe('R-26 Element Plus 引入方式', () => {
  test.each([
    ["import { ElButton } from 'element-plus'", 'apps/script/src/example.ts'],
    ["import zhTw from 'element-plus/dist/locale/zh-tw.mjs'", 'apps/shell/src/App.vue.ts'],
    ["import 'element-plus/dist/index.css'", 'apps/script/src/main.ts'],
  ])('%s：通過', (code, path) => {
    expect(check(code, path)).toEqual([])
  })

  test.each([
    "import { ElButton } from 'element-plus/es'",
    "import ElButton from 'element-plus/lib/components/button'",
    "export { ElButton } from 'element-plus/es'",
    "const load = () => import('element-plus/es')",
    "import 'element-plus/dist/index.css'",
    "import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'",
    "import './main'",
  ])('%s：失敗', (code) => {
    expect(check(code)).toEqual(['R-26'])
  })

  test('.vue 的 script 和 style 都檢查，行號對得上原檔', () => {
    const code = `<template><p /></template>
<script setup lang="ts">
import { ref } from 'vue'
import { ElButton } from 'element-plus/es'
</script>
<style>
@import 'element-plus/dist/index.css';
</style>`
    const violations = checkSource({ path: 'apps/script/src/A.vue', code })
    expect(violations).toMatchObject([
      { rule: 'R-26', line: 4 },
      { rule: 'R-26', line: 6 },
    ])
  })
})

describe('R-27 store 前綴', () => {
  test('有自己的前綴就通過，主站不限制', () => {
    expect(check("defineStore('script:draft', () => {})")).toEqual([])
    expect(check("defineStore('episodes', () => {})", 'apps/shell/src/store.ts')).toEqual([])
  })

  test.each([
    "defineStore('draft', () => {})",
    "defineStore('fact-check:draft', () => {})",
    'defineStore(id, () => {})',
    "defineStore({ id: 'draft' })",
    "import { defineStore as create } from 'pinia'\ncreate('draft', () => {})",
    "import * as pinia from 'pinia'\npinia.defineStore('draft', () => {})",
  ])('%s：失敗', (code) => {
    expect(check(code)).toEqual(['R-27'])
  })
})

describe('R-30 子站的資料界線', () => {
  test('主站可以用 localStorage，註解裡提到也沒關係', () => {
    expect(check('window.localStorage', 'apps/shell/src/storage/index.ts')).toEqual([])
    expect(check('// 不要用 localStorage')).toEqual([])
  })

  test.each([
    "localStorage.getItem('a')",
    'window.localStorage.clear()',
    "window['localStorage']",
    'const { localStorage: storage } = window',
    "import { useNewsStore } from '../../fact-check/src/news-store'",
    "const load = () => import('../../fact-check/src/routes')",
    "import.meta.glob('../../fact-check/src/*.ts')",
    "import '@podcast-studio/fact-check'",
  ])('%s：失敗', (code) => {
    expect(check(code)).toEqual(['R-30'])
  })

  test('可以引用自己的檔案和共用契約', () => {
    expect(check("import '../src/routes'\nimport '@podcast-studio/contracts/host'")).toEqual([])
  })
})

test('依賴裡不能有其他 app 或 resolver', () => {
  const code = JSON.stringify({
    dependencies: { '@podcast-studio/contracts': 'workspace:*', '@podcast-studio/fact-check': 'workspace:*' },
    devDependencies: { 'unplugin-vue-components': '1.0.0' },
  })
  const violations = checkPackageJson({ path: 'apps/script/package.json', code })
  expect(violations.map(({ rule }) => rule)).toEqual(['R-30', 'R-26'])
})
