import { movieSummary, tvSummary } from '@/lib/tmdb/media'
import type { MediaSummary, TmdbCastCredit } from '@/lib/tmdb/types'

/** Talk-shows et actualités : des apparitions « dans son propre rôle » qui noieraient la vraie filmographie. */
const EXCLUDED_GENRES = new Set([10767, 10763])

export interface FilmographyEntry extends MediaSummary {
  voteCount: number
  popularity: number
}

/**
 * Rôles d'une personne, un titre par carte : TMDB renvoie une entrée par personnage (plusieurs rôles
 * dans un même film, ou un rôle par saison), fusionnées ici. Les plus connus d'abord (nombre de votes).
 */
export function actingCredits(cast: TmdbCastCredit[]): FilmographyEntry[] {
  const byTitle = new Map<string, { entry: FilmographyEntry; roles: Set<string> }>()

  for (const credit of cast) {
    if (credit.genre_ids.some((genre) => EXCLUDED_GENRES.has(genre))) continue
    const key = `${credit.media_type}-${credit.id}`
    const existing = byTitle.get(key)
    const role = credit.character?.trim()
    if (existing) {
      if (role) existing.roles.add(role)
      continue
    }
    const summary = credit.media_type === 'movie' ? movieSummary(credit) : tvSummary(credit)
    byTitle.set(key, {
      entry: { ...summary, voteCount: credit.vote_count, popularity: credit.popularity },
      roles: new Set(role ? [role] : []),
    })
  }

  return [...byTitle.values()]
    .map(({ entry, roles }) => ({ ...entry, role: roles.size > 0 ? [...roles].join(' / ') : undefined }))
    .sort((a, b) => b.voteCount - a.voteCount)
}
