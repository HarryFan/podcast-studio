import { expect, test, vi } from 'vitest'
import { createFaultDemo } from './fault-demo'

test('R-38 只影響選到的子站，切回正常就恢復', async () => {
  const real = vi.fn(async () => ({ status: 'ready' as const, routes: [] }))
  const { modes, isActive, loadStep } = createFaultDemo(real)
  expect(isActive.value).toBe(false)

  modes.script = 'failed'
  expect(isActive.value).toBe(true)
  expect(await loadStep('script')).toEqual({ status: 'failed' })
  expect(await loadStep('script')).toEqual({ status: 'failed' })
  expect(real).not.toHaveBeenCalled()
  expect(await loadStep('fact-check')).toMatchObject({ status: 'ready' })

  modes.script = 'incompatible'
  expect(await loadStep('script')).toEqual({ status: 'incompatible', remoteVersion: '2.0.0' })

  modes.script = 'normal'
  expect(isActive.value).toBe(false)
  expect(await loadStep('script')).toMatchObject({ status: 'ready' })
})
