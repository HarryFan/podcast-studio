import { getInstance } from '@module-federation/runtime'
import { createFaultDemo } from './fault-demo'
import { createStepLoader, type FederationRuntime } from './load-step'

function getRuntime(): FederationRuntime {
  const instance = getInstance()
  if (!instance) throw new Error('Module Federation 還沒有初始化')
  return instance
}

const loadRemoteStep = createStepLoader({
  runtime: {
    registerRemotes: (remotes, options) => getRuntime().registerRemotes(remotes, options),
    loadRemote: (id) => getRuntime().loadRemote(id),
  },
  entries: __REMOTE_ENTRIES__,
})

export const faultDemo = createFaultDemo(loadRemoteStep)
