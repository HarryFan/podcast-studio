import type { Episode, FactCheckResult, StepState, Verdict } from '@podcast-studio/contracts'
import { STEP_ORDER } from '@podcast-studio/contracts/host'

export const SCHEMA_VERSION = 1

const VERDICTS: readonly Verdict[] = ['true', 'partly-true', 'false', 'insufficient']
const STATUSES: readonly StepState['status'][] = ['not-started', 'in-progress', 'done']

type Fields = Record<string, unknown>

function isObject(value: unknown): value is Fields {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function hasStrings(value: Fields, keys: string[]): boolean {
  return keys.every((key) => typeof value[key] === 'string')
}

function isListOf(value: unknown, check: (item: unknown) => boolean): boolean {
  return Array.isArray(value) && value.every(check)
}

function isFactCheck(value: unknown): value is FactCheckResult {
  return (
    isObject(value) &&
    VERDICTS.includes(value.verdict as Verdict) &&
    hasStrings(value, ['sourceName', 'sourceUrl', 'note'])
  )
}

function isNews(value: unknown): boolean {
  return (
    isObject(value) &&
    hasStrings(value, ['id', 'title', 'claim', 'newsUrl']) &&
    (value.factCheck === null || isFactCheck(value.factCheck))
  )
}

function isScript(value: unknown): boolean {
  return (
    isObject(value) &&
    hasStrings(value, ['opening', 'closing']) &&
    isObject(value.bodies) &&
    Object.values(value.bodies).every((body) => typeof body === 'string')
  )
}

function isRetake(value: unknown): boolean {
  return (
    isObject(value) &&
    hasStrings(value, ['id', 'sectionId', 'sectionLabel']) &&
    typeof value.elapsedSeconds === 'number'
  )
}

function isStep(value: unknown): boolean {
  return (
    isObject(value) &&
    STATUSES.includes(value.status as StepState['status']) &&
    (value.reminder === null || typeof value.reminder === 'string') &&
    typeof value.needsReconfirm === 'boolean'
  )
}

function isEpisode(value: unknown): value is Episode {
  if (!isObject(value)) return false
  const { news, script, prompter, steps } = value
  return (
    hasStrings(value, ['id', 'number', 'title']) &&
    isListOf(news, isNews) &&
    isScript(script) &&
    isObject(prompter) &&
    typeof prompter.fontSize === 'number' &&
    isListOf(prompter.retakes, isRetake) &&
    isObject(steps) &&
    STEP_ORDER.every((step) => isStep(steps[step]))
  )
}

/** 讀不懂就回傳 null。集數是固定的，少了任何一集也算讀不懂。 */
export function parseEpisodes(raw: string, requiredIds: string[]): Episode[] | null {
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return null
  }
  if (!isObject(data) || data.schemaVersion !== SCHEMA_VERSION) return null
  if (!Array.isArray(data.episodes) || !data.episodes.every(isEpisode)) return null
  const episodes: Episode[] = data.episodes
  return requiredIds.every((id) => episodes.some((episode) => episode.id === id)) ? episodes : null
}

export function serializeEpisodes(episodes: readonly Episode[]): string {
  return JSON.stringify({ schemaVersion: SCHEMA_VERSION, episodes })
}
