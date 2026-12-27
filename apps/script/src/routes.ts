import { CONTRACT_VERSION, type RemoteModule } from '@podcast-studio/contracts'
import ScriptView from './ScriptView.vue'

export const contractVersion: RemoteModule['contractVersion'] = CONTRACT_VERSION

export const routes: RemoteModule['routes'] = [
  { path: '', name: 'script:editor', component: ScriptView },
]
