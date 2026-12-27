import { CONTRACT_VERSION, type RemoteModule } from '@podcast-studio/contracts'
import FactCheckView from './FactCheckView.vue'

export const contractVersion: RemoteModule['contractVersion'] = CONTRACT_VERSION

export const routes: RemoteModule['routes'] = [
  { path: '', name: 'fact-check:news', component: FactCheckView },
]
