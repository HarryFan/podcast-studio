import {
  CONTRACT_VERSION,
  isContractCompatible,
  type RemoteModule,
  type StepId,
} from '@podcast-studio/contracts'

export type StepLoadResult =
  | { status: 'ready'; routes: RemoteModule['routes'] }
  | { status: 'failed' }
  | { status: 'incompatible'; remoteVersion: string }

/** Module Federation 執行期裡會用到的部分，測試時可以換成假的。 */
export interface FederationRuntime {
  registerRemotes(
    remotes: { name: string; entry: string; type: 'module' }[],
    options?: { force?: boolean },
  ): void
  loadRemote(id: string): Promise<unknown>
}

interface StepLoaderOptions {
  runtime: FederationRuntime
  entries: Partial<Record<StepId, string>>
  hostVersion?: string
  timeoutMs?: number
}

export function createStepLoader({
  runtime,
  entries,
  hostVersion = CONTRACT_VERSION,
  timeoutMs = 10_000,
}: StepLoaderOptions) {
  const ready = new Map<StepId, StepLoadResult>()
  const attempts = new Map<StepId, number>()

  async function loadModule(step: StepId): Promise<StepLoadResult> {
    const baseEntry = entries[step]
    if (!baseEntry) throw new Error('還沒有設定子站網址')

    const attempt = attempts.get(step) ?? 0
    attempts.set(step, attempt + 1)

    // 執行期和瀏覽器都會記住上次失敗的結果，所以重試時要強制重新註冊，並換一個網址。
    const isRetry = attempt > 0
    const name = step.replace('-', '_')
    const entry = isRetry ? `${baseEntry}?retry=${Date.now()}` : baseEntry
    runtime.registerRemotes([{ name, entry, type: 'module' }], { force: isRetry })

    const remote = (await runtime.loadRemote(`${name}/routes`)) as Partial<RemoteModule> | null
    if (!remote) return { status: 'failed' }
    if (!isContractCompatible(hostVersion, remote.contractVersion)) {
      return { status: 'incompatible', remoteVersion: remote.contractVersion ?? '未提供' }
    }
    if (!Array.isArray(remote.routes)) return { status: 'failed' }
    return { status: 'ready', routes: remote.routes }
  }

  return async function loadStep(step: StepId): Promise<StepLoadResult> {
    const loaded = ready.get(step)
    if (loaded) return loaded

    let timer: ReturnType<typeof setTimeout> | undefined
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error(`超過 ${timeoutMs / 1000} 秒`)), timeoutMs)
    })

    try {
      const result = await Promise.race([loadModule(step), timeout])
      if (result.status === 'ready') ready.set(step, result)
      return result
    } catch (error) {
      console.error(`載入子站 ${step} 失敗`, error)
      return { status: 'failed' }
    } finally {
      clearTimeout(timer)
    }
  }
}

export type LoadStep = ReturnType<typeof createStepLoader>
