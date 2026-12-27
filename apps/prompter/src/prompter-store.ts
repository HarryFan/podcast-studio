import type { EpisodeApi, Retake, StepStatus } from '@podcast-studio/contracts'
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { clampFontSize, getSections, type Section } from './prompter-rules'

export const usePrompterStore = defineStore('prompter:session', () => {
  const phase = ref<'loading' | 'ready' | 'prompting' | 'ended'>('loading')
  const sections = ref<Section[]>([])
  const index = ref(0)
  const fontSize = ref(0)
  const retakes = ref<Retake[]>([])
  const section = computed(() => sections.value[index.value])

  let api: EpisodeApi | null = null
  let status: StepStatus = 'not-started'
  let visit = 0

  async function enter(nextApi: EpisodeApi) {
    const current = ++visit
    phase.value = 'loading'
    api = nextApi
    const episode = await nextApi.getEpisode()
    // 等資料時可能已經換到別集。
    if (current !== visit) return
    sections.value = getSections(episode)
    fontSize.value = episode.prompter.fontSize
    retakes.value = episode.prompter.retakes
    status = episode.steps.prompter.status
    phase.value = status === 'not-started' ? 'ready' : 'ended'
  }

  async function save() {
    await api?.savePrompter(
      { fontSize: fontSize.value, retakes: retakes.value },
      { status, reminder: null },
    )
  }

  /** 「開始」和「重新開始」都從第一段、沒有標記開始。 */
  function start() {
    if (sections.value.length === 0) return
    index.value = 0
    retakes.value = []
    status = 'in-progress'
    phase.value = 'prompting'
    void save()
  }

  function end() {
    phase.value = 'ended'
  }

  /** 沒有下一段可以去時回傳 false。 */
  function next(): boolean {
    if (index.value >= sections.value.length - 1) return false
    index.value += 1
    return true
  }

  function previous() {
    if (index.value > 0) index.value -= 1
  }

  function changeFontSize(delta: number) {
    const size = clampFontSize(fontSize.value + delta)
    if (size === fontSize.value) return
    fontSize.value = size
    void save()
  }

  function mark(elapsedSeconds: number) {
    if (!section.value) return
    const { id: sectionId, label: sectionLabel } = section.value
    retakes.value.push({ id: crypto.randomUUID(), sectionId, sectionLabel, elapsedSeconds })
    void save()
  }

  function removeRetake(id: string) {
    retakes.value = retakes.value.filter((retake) => retake.id !== id)
    void save()
  }

  function complete() {
    status = 'done'
    void save()
  }

  return {
    phase,
    sections,
    index,
    fontSize,
    retakes,
    section,
    enter,
    start,
    end,
    next,
    previous,
    changeFontSize,
    mark,
    removeRetake,
    complete,
  }
})
