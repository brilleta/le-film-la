import { jobLabel } from '@/lib/tmdb/jobs'
import { movieSummary, tvSummary } from '@/lib/tmdb/media'
import type { MediaSummary, TmdbCastCredit, TmdbCrewCredit, TmdbPersonCredit } from '@/lib/tmdb/types'

/** Talk-shows et actualités : des apparitions « dans son propre rôle » qui noieraient la vraie filmographie. */
const EXCLUDED_GENRES = new Set([10767, 10763])

export interface FilmographyEntry extends MediaSummary {
  voteCount: number
  popularity: number
}

/**
 * Un titre par carte : TMDB renvoie une entrée par personnage ou par poste (plusieurs rôles dans un
 * même film, un rôle par saison, réalisateur et scénariste…), fusionnées ici en un libellé.
 * Les plus connus d'abord (nombre de votes).
 */
function groupByTitle<T extends TmdbPersonCredit>(credits: T[], labelOf: (credit: T) => string | undefined) {
  const byTitle = new Map<string, { entry: FilmographyEntry; labels: Set<string> }>()

  for (const credit of credits) {
    if (credit.genre_ids.some((genre) => EXCLUDED_GENRES.has(genre))) continue
    const key = `${credit.media_type}-${credit.id}`
    const label = labelOf(credit)?.trim()
    const existing = byTitle.get(key)
    if (existing) {
      if (label) existing.labels.add(label)
      continue
    }
    const summary = credit.media_type === 'movie' ? movieSummary(credit) : tvSummary(credit)
    byTitle.set(key, {
      entry: { ...summary, voteCount: credit.vote_count, popularity: credit.popularity },
      labels: new Set(label ? [label] : []),
    })
  }

  return [...byTitle.values()]
    .map(({ entry, labels }) => ({ ...entry, subtitle: labels.size > 0 ? [...labels].join(' / ') : undefined }))
    .sort((a, b) => b.voteCount - a.voteCount)
}

/** Rôles, avec le ou les personnages joués. */
export const actingCredits = (cast: TmdbCastCredit[]) => groupByTitle(cast, (credit) => credit.character)

/** Postes techniques (réalisation, scénario, production…), traduits. */
export const crewCredits = (crew: TmdbCrewCredit[]) => groupByTitle(crew, (credit) => jobLabel(credit.job))
