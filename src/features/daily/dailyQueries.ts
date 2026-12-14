import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import { apiFetch } from '@/lib/api'
import type { DailyGameInfo, DailyMovie, GiveUpResponse, GuessResponse } from './types'

export const dailyKey = ['daily'] as const

/** Jeu du jour : numéro et date de Paris (la clé de la partie dans le navigateur). */
export const dailyTodayOptions = () =>
  queryOptions({
    queryKey: [...dailyKey, 'today'],
    queryFn: ({ signal }) => apiFetch<DailyGameInfo>('/api/daily/today', { signal }),
    staleTime: 5 * 60 * 1000,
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

export function postGiveUp(date: string) {
  return apiFetch<GiveUpResponse>(`/api/daily/${date}/give-up`, { method: 'POST' })
}

/** Affiche floutée par le back : jamais l'URL de l'affiche nette avant la fin de la partie. */
export const hintPosterUrl = (date: string, level: 1 | 2, attempts: number) =>
  `/api/daily/${date}/hints/poster?${new URLSearchParams({ level: String(level), attempts: String(attempts) })}`
