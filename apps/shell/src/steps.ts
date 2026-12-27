import type { Episode, StepId, StepStatus } from '@podcast-studio/contracts'
import { STEP_ORDER } from '@podcast-studio/contracts/host'

export const STEP_LABELS: Record<StepId, string> = {
  'fact-check': '事實查核',
  script: '口播稿',
  prompter: '提詞機',
}

export const STATUS_LABELS: Record<StepStatus, string> = {
  'not-started': '未開始',
  'in-progress': '進行中',
  done: '已完成',
}

/** R-01：第一個還沒完成的步驟，全部完成就到最後一步。 */
export function getEntryStep(steps: Episode['steps']): StepId {
  return STEP_ORDER.find((step) => steps[step].status !== 'done') ?? 'prompter'
}

/** R-03、R-04：進入某一步時要顯示的提醒，照步驟順序排。 */
export function getReminders(steps: Episode['steps'], current: StepId): string[] {
  const reminders: string[] = []
  for (const step of STEP_ORDER.slice(0, STEP_ORDER.indexOf(current) + 1)) {
    const { status, reminder, needsReconfirm } = steps[step]
    if (needsReconfirm) reminders.push(`前面的內容改過了，請重新確認${STEP_LABELS[step]}。`)
    else if (step !== current && status !== 'done' && reminder) reminders.push(reminder)
  }
  return reminders
}
