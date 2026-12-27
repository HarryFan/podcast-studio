import { STEP_ORDER } from '@podcast-studio/contracts/host'
import { createRouter, createWebHistory } from 'vue-router'
import { leaveGuards } from './leave-guards'
import { getEntryStep } from './steps'
import { episodeRepository } from './storage'
import EpisodeView from './views/EpisodeView.vue'
import HomeView from './views/HomeView.vue'
import NotFoundView from './views/NotFoundView.vue'
import StepContainer from './views/StepContainer.vue'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: HomeView },
    {
      path: '/episodes/:id',
      component: EpisodeView,
      props: true,
      redirect(to) {
        const id = String(to.params.id)
        const episode = episodeRepository.find(id)
        // 集數不存在時去哪一步都一樣，EpisodeView 會顯示找不到。
        const step = episode ? getEntryStep(episode.steps) : STEP_ORDER[0]
        return `/episodes/${encodeURIComponent(id)}/${step}`
      },
      // 先放好三個步驟的容器，直接貼網址時才找得到路由。子站的路由等載入後再掛進來。
      children: STEP_ORDER.map((step) => ({
        path: step,
        name: step,
        component: StepContainer,
        props: { step },
      })),
    },
    { path: '/:path(.*)*', component: NotFoundView, props: { message: '找不到這個頁面' } },
  ],
})

// 掛上子站路由時會對同一個網址重新比對，那不算離開。
router.beforeEach((to, from) => to.path === from.path || leaveGuards.canLeave())
