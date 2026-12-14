import { infiniteQueryOptions, keepPreviousData, queryOptions } from '@tanstack/react-query'
import { apiFetch } from '@/lib/api'
import type { ArchivePage, DailyGameInfo, DailyGlobalStats, DailyMovie, GameState, GiveUpResponse, GuessResponse, PlayerStats } from './types'

export const dailyKey = ['daily'] as const

/** `day` : `today` (le back décide de la date, à l'heure de Paris) ou AAAA-MM-JJ pour une archive. */
export const dailyGameKey = (day: string) => [...dailyKey, 'game', day] as const

export const dailyTodayKey = dailyGameKey('today')

/**
 * Jeu d'un jour : numéro et date de Paris (la clé de la partie anonyme dans le navigateur), et la partie enregistrée
 * d'un joueur connecté. Supprimé au login et au logout avec les autres données du compte.
 */
export const dailyGameOptions = (day: string) =>
  queryOptions({
    queryKey: dailyGameKey(day),
    queryFn: ({ signal }) => apiFetch<DailyGameInfo>(`/api/daily/${day}`, { signal }),
    staleTime: 5 * 60 * 1000,
  })

/** Archives du joueur connecté, par tranches de 30 jours en remontant le temps. */
export const myGamesOptions = () =>
  infiniteQueryOptions({
    queryKey: [...dailyKey, 'me', 'games'],
    queryFn: ({ pageParam, signal }) =>
      apiFetch<ArchivePage>(`/api/daily/me/games${pageParam ? `?${new URLSearchParams({ to: pageParam })}` : ''}`, {
        signal,
      }),
    initialPageParam: '',
    getNextPageParam: (last) => {
      const oldest = last.days.at(-1)?.date
      if (!oldest || oldest <= last.firstGameDate) return undefined
      const previous = new Date(`${oldest}T00:00:00Z`)
      previous.setUTCDate(previous.getUTCDate() - 1)
      return previous.toISOString().slice(0, 10)
    },
  })

export const dailySearchOptions = (query: string) =>
  queryOptions({
    queryKey: [...dailyKey, 'search', query],
    queryFn: ({ signal }) =>
      apiFetch<DailyMovie[]>(`/api/daily/search?${new URLSearchParams({ q: query })}`, { signal }),
    enabled: query.length > 0,
    staleTime: 10 * 60 * 1000,
    placeholderData: keepPreviousData,
  })

export function postGuess(date: string, tmdbId: number, previousGuesses: number[]) {
  return apiFetch<GuessResponse>(`/api/daily/${date}/guesses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tmdbId, previousGuesses }),
  })
}

export const myStatsKey = [...dailyKey, 'me', 'stats'] as const

export const myStatsOptions = () =>
  queryOptions({
    queryKey: myStatsKey,
    queryFn: ({ signal }) => apiFetch<PlayerStats>('/api/daily/me/stats', { signal }),
  })

/** Rattache au compte la partie anonyme du jour ; `guesses` du plus ancien au plus récent. */
export function postImport(date: string, guesses: number[], gaveUp: boolean) {
  return apiFetch<GameState>(`/api/daily/${date}/import`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ guesses, gaveUp }),
  })
}

/** `attempts` : essais faits, pour les statistiques du jour d'un anonyme (un connecté est compté sur sa partie en base). */
export function postGiveUp(date: string, attempts?: number) {
  const query = attempts === undefined ? '' : `?${new URLSearchParams({ attempts: String(attempts) })}`
  return apiFetch<GiveUpResponse>(`/api/daily/${date}/give-up${query}`, { method: 'POST' })
}

/**
 * Statistiques globales d'un jour, à afficher une fois la partie terminée. Le back les compte en asynchrone (Kafka) :
 * une relecture rapide fait apparaître la partie qu'on vient de finir, puis une relecture lente suit les autres joueurs.
 */
export const dailyStatsOptions = (date: string) =>
  queryOptions({
    queryKey: [...dailyKey, 'stats', date],
    queryFn: ({ signal }) => apiFetch<DailyGlobalStats>(`/api/daily/${date}/stats`, { signal }),
    refetchInterval: (query) => (query.state.dataUpdateCount < 2 ? 2_000 : 30_000),
  })

/**
 * Affiche floutée par le back : jamais l'URL de l'affiche nette avant la fin de la partie. `attempts` : pour un
 * anonyme seulement (un connecté est jugé sur sa partie en base).
 */
export function hintPosterUrl(date: string, level: 1 | 2, attempts?: number) {
  const params = new URLSearchParams({ level: String(level) })
  if (attempts !== undefined) params.set('attempts', String(attempts))
  return `/api/daily/${date}/hints/poster?${params}`
}
