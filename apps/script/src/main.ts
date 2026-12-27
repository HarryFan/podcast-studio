import { HOST_CONTEXT_KEY } from '@podcast-studio/contracts'
import { createDemoEpisodes, createMemoryHost } from '@podcast-studio/contracts/mock'
import 'element-plus/dist/index.css'
import { createPinia } from 'pinia'
import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import '../../../config/theme.css'
import App from './App.vue'
import { routes } from './routes'

const [, episode] = createDemoEpisodes()

const router = createRouter({
  history: createWebHistory(),
  routes: [{ path: '/', children: routes }],
})

createApp(App)
  .use(createPinia())
  .use(router)
  .provide(HOST_CONTEXT_KEY, createMemoryHost(episode))
  .mount('#app')
