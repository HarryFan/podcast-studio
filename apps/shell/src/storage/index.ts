import { createEpisodeRepository } from './episode-repository'

export const episodeRepository = createEpisodeRepository(() => window.localStorage)
