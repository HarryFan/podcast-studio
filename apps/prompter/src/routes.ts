import { CONTRACT_VERSION, type RemoteModule } from '@podcast-studio/contracts'
import PrompterView from './PrompterView.vue'

export const contractVersion: RemoteModule['contractVersion'] = CONTRACT_VERSION

export const routes: RemoteModule['routes'] = [
  { path: '', name: 'prompter:main', component: PrompterView },
]
