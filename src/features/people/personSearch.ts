import { z } from 'zod'
import type { FilmographyEntry } from './filmography'

export const PERSON_KINDS = ['all', 'movie', 'tv'] as const
export const PERSON_SORTS = ['popular', 'recent', 'oldest'] as const

export const personSearchDefaults = { kind: 'all', sort: 'popular' } as const

// default : les liens vers une personne n'ont pas à préciser les filtres ; catch : une URL bricolée retombe sur le défaut.
export const personSearchSchema = z.object({
  kind: z.enum(PERSON_KINDS).default(personSearchDefaults.kind).catch(personSearchDefaults.kind),
  sort: z.enum(PERSON_SORTS).default(personSearchDefaults.sort).catch(personSearchDefaults.sort),
})

export type PersonSearch = z.output<typeof personSearchSchema>

/** Les titres sans date (annoncés, pas encore sortis) restent en fin de liste dans les tris par date. */
function byDate(direction: 1 | -1) {
  return (a: FilmographyEntry, b: FilmographyEntry) => {
    if (!a.date || !b.date) return Number(!a.date) - Number(!b.date)
    return a.date.localeCompare(b.date) * direction
  }
}

export function filterAndSort(entries: FilmographyEntry[], { kind, sort }: PersonSearch) {
  const kept = kind === 'all' ? entries : entries.filter((entry) => entry.mediaType === kind)
  if (sort === 'popular') return kept // actingCredits / crewCredits trient déjà par nombre de votes
  return kept.toSorted(byDate(sort === 'recent' ? -1 : 1))
}
