import type { StepId } from '@podcast-studio/contracts'
import { computed, reactive } from 'vue'
import type { LoadStep, StepLoadResult } from './load-step'

export type FaultMode = 'normal' | 'failed' | 'incompatible'

const SIMULATED_RESULTS: Record<Exclude<FaultMode, 'normal'>, StepLoadResult> = {
  failed: { status: 'failed' },
  incompatible: { status: 'incompatible', remoteVersion: '2.0.0' },
}

/** R-38：模擬子站出問題。只放在記憶體，重新整理就全部回到正常。 */
export function createFaultDemo(loadStep: LoadStep) {
  const modes = reactive<Record<StepId, FaultMode>>({
    'fact-check': 'normal',
    script: 'normal',
    prompter: 'normal',
  })
  const isActive = computed(() => Object.values(modes).some((mode) => mode !== 'normal'))

  async function loadStepWithFaults(step: StepId): Promise<StepLoadResult> {
    const mode = modes[step]
    return mode === 'normal' ? loadStep(step) : SIMULATED_RESULTS[mode]
  }

  return { modes, isActive, loadStep: loadStepWithFaults }
}
