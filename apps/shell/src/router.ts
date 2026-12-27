import { STEP_ORDER } from '@podcast-studio/contracts/host'
import { createRouter, createWebHistory } from 'vue-router'
import EpisodeView from './views/EpisodeView.vue'
import HomeView from './views/HomeView.vue'
import StepContainer from './views/StepContainer.vue'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: HomeView },
    {
      path: '/episodes/:id',
      component: EpisodeView,
      props: true,
      // 先放好三個步驟的容器，直接貼網址時才找得到路由。子站的路由等載入後再掛進來。
      children: STEP_ORDER.map((step) => ({
        path: step,
        name: step,
        component: StepContainer,
        props: { step },
      })),
    },
  ],
})
