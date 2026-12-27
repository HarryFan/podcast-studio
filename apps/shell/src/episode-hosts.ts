import type { HostContext } from '@podcast-studio/contracts'
import { createDemoEpisodes, createMemoryHost } from '@podcast-studio/contracts/mock'

const hosts = new Map(createDemoEpisodes().map((episode) => [episode.id, createMemoryHost(episode)]))

export function getEpisodeHost(id: string): HostContext | undefined {
  return hosts.get(id)
}
