import ts from 'typescript'
import { parse } from 'vue/compiler-sfc'

export interface SourceFile {
  /** 從 repo 根目錄算起的路徑，例如 apps/script/src/main.ts。 */
  path: string
  code: string
}

export interface Violation {
  path: string
  line?: number
  rule: 'R-25' | 'R-26' | 'R-27' | 'R-30'
  message: string
}

export const HOST_APP = 'shell'
const SHARED_PACKAGES = ['vue', 'pinia', 'vue-router', 'element-plus']
const SHARED_CONFIG = '/config/federation-shared.ts'
const ELEMENT_PLUS_STYLE = 'element-plus/dist/index.css'
const ELEMENT_PLUS_LOCALE = 'element-plus/dist/locale/zh-tw.mjs'
const RESOLVER_PLUGINS = ['unplugin-vue-components', 'unplugin-auto-import', 'unplugin-element-plus']

function getApp(path: string): string {
  return path.split('/')[1] ?? ''
}

function resolvePath(from: string, specifier: string): string {
  return decodeURIComponent(new URL(specifier, `file:///${from}`).pathname)
}

function isPackage(specifier: string, name: string): boolean {
  return specifier === name || specifier.startsWith(`${name}/`)
}

/** 取出要檢查的程式，.vue 檔只取 script。line 是該段在檔案裡從第幾行開始。 */
function getScripts({ path, code }: SourceFile): { code: string; line: number }[] {
  if (!path.endsWith('.vue')) return [{ code, line: 1 }]
  const { descriptor, errors } = parse(code, { filename: path })
  if (errors.length > 0) throw new Error(`${path} 解析失敗：${errors[0]!.message}`)
  return [descriptor.script, descriptor.scriptSetup].flatMap((block) =>
    block ? [{ code: block.content, line: block.loc.start.line }] : [],
  )
}

function walk(node: ts.Node, visit: (node: ts.Node) => void) {
  visit(node)
  ts.forEachChild(node, (child) => walk(child, visit))
}

/** 不只看 import，所有字串都檢查，動態載入和 import.meta.glob 也算在內。 */
function checkSpecifier(path: string, specifier: string): Omit<Violation, 'path' | 'line'>[] {
  const app = getApp(path)
  const entry = `apps/${app}/src/main.ts`

  if (specifier.startsWith('./') || specifier.startsWith('../')) {
    const target = resolvePath(path, specifier)
    const [, folder, targetApp] = target.split('/')
    if (folder === 'apps' && targetApp && targetApp !== app) {
      return [{ rule: 'R-30', message: `不能引用其他 app 的程式：${specifier}` }]
    }
    if (target.replace(/\.ts$/, '') === `/${entry.replace(/\.ts$/, '')}`) {
      return [{ rule: 'R-26', message: 'main.ts 會載入樣式，只能當單獨執行的入口，不能被引用' }]
    }
    return []
  }

  if (specifier.startsWith('@podcast-studio/') && !isPackage(specifier, '@podcast-studio/contracts')) {
    return [{ rule: 'R-30', message: `不能引用其他 app 的程式：${specifier}` }]
  }
  if (RESOLVER_PLUGINS.some((name) => isPackage(specifier, name))) {
    return [{ rule: 'R-26', message: `不能用 resolver：${specifier}` }]
  }
  if (specifier === ELEMENT_PLUS_STYLE) {
    if (path === entry) return []
    return [{ rule: 'R-26', message: `Element Plus 的樣式只能在 ${entry} 載入` }]
  }
  if (specifier.startsWith('element-plus/') && specifier !== ELEMENT_PLUS_LOCALE) {
    return [{ rule: 'R-26', message: `元件要從 element-plus 引入，不能用 ${specifier}` }]
  }
  return []
}

/** R-26、R-27、R-30。 */
export function checkSource(file: SourceFile): Violation[] {
  const { path } = file
  const app = getApp(path)
  const isRemote = app !== HOST_APP
  const violations: Violation[] = []

  for (const script of getScripts(file)) {
    const source = ts.createSourceFile(path, script.code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)
    const report = (node: ts.Node, rule: Violation['rule'], message: string) => {
      const { line } = source.getLineAndCharacterOfPosition(node.getStart())
      violations.push({ path, line: script.line + line, rule, message })
    }

    /** import { defineStore as xxx } 改過名字也要認得。 */
    const defineStoreNames = new Set(['defineStore'])
    walk(source, (node) => {
      if (ts.isImportSpecifier(node) && node.propertyName?.text === 'defineStore') {
        defineStoreNames.add(node.name.text)
      }
    })

    walk(source, (node) => {
      if (ts.isStringLiteralLike(node)) {
        for (const { rule, message } of checkSpecifier(path, node.text)) report(node, rule, message)
      }
      if (!isRemote) return

      if ((ts.isIdentifier(node) || ts.isStringLiteralLike(node)) && node.text === 'localStorage') {
        report(node, 'R-30', '子站不能直接使用 localStorage，要透過主站注入的介面')
      }
      if (ts.isCallExpression(node)) {
        const callee = ts.isPropertyAccessExpression(node.expression)
          ? node.expression.name
          : node.expression
        if (!ts.isIdentifier(callee) || !defineStoreNames.has(callee.text)) return
        const id = node.arguments[0]
        if (!id || !ts.isStringLiteralLike(id) || !id.text.startsWith(`${app}:`)) {
          report(node, 'R-27', `store id 要直接寫成字串，並以 ${app}: 開頭`)
        }
      }
    })
  }

  if (path.endsWith('.vue')) {
    for (const style of parse(file.code, { filename: path }).descriptor.styles) {
      if (!/['"(]element-plus\//.test(style.content) && !style.src?.startsWith('element-plus/')) continue
      const message = `Element Plus 的樣式只能在 apps/${app}/src/main.ts 載入`
      violations.push({ path, line: style.loc.start.line, rule: 'R-26', message })
    }
  }
  return violations
}

/** R-25：每個 app 都要用同一份共用設定。 */
export function checkFederationConfig({ path, code }: SourceFile): Violation[] {
  const source = ts.createSourceFile(path, code, ts.ScriptTarget.Latest, true)
  let importsSharedConfig = false
  let calls = 0
  let validCalls = 0

  walk(source, (node) => {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      const bindings = node.importClause?.namedBindings
      importsSharedConfig ||=
        node.moduleSpecifier.text.startsWith('.') &&
        resolvePath(path, node.moduleSpecifier.text) === SHARED_CONFIG &&
        !!bindings &&
        ts.isNamedImports(bindings) &&
        bindings.elements.some(({ name, propertyName }) => name.text === 'sharedPackages' && !propertyName)
    }
    if (!ts.isCallExpression(node) || node.expression.getText() !== 'federation') return
    calls += 1
    const options = node.arguments[0]
    if (!options || !ts.isObjectLiteralExpression(options)) return
    // 後面的展開可能蓋掉 shared，所以不接受展開。
    if (options.properties.some(ts.isSpreadAssignment)) return
    const shared = options.properties.filter((property) => property.name?.getText() === 'shared')
    const [only] = shared
    if (shared.length === 1 && only && ts.isPropertyAssignment(only)) {
      if (only.initializer.getText() === 'sharedPackages') validCalls += 1
    }
  })

  if (importsSharedConfig && calls === 1 && validCalls === 1) return []
  const message = 'federation 的 shared 要直接用 config/federation-shared.ts 的 sharedPackages'
  return [{ path, rule: 'R-25', message }]
}

/** R-25：共用設定本身要包含四個套件，而且都是 singleton。 */
export function checkSharedPackages(shared: Record<string, unknown>): Violation[] {
  return SHARED_PACKAGES.filter((name) => {
    const options = shared[name]
    return !(options && typeof options === 'object' && 'singleton' in options && options.singleton === true)
  }).map((name) => ({
    path: SHARED_CONFIG.slice(1),
    rule: 'R-25',
    message: `${name} 要設成 singleton`,
  }))
}

/** R-26、R-30：依賴裡也不能有 resolver 或其他 app。 */
export function checkPackageJson({ path, code }: SourceFile): Violation[] {
  const { dependencies, devDependencies, peerDependencies } = JSON.parse(code)
  return Object.keys({ ...dependencies, ...devDependencies, ...peerDependencies }).flatMap((name) =>
    checkSpecifier(path, name).map((violation) => ({ path, ...violation })),
  )
}
