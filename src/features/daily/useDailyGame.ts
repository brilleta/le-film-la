import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'
import { ApiError, errorReference } from '@/lib/api'
import {
  anonymousHintsKey,
  anonymousHintsOptions,
  dailyGameKey,
  jokerImageUrl,
  myStatsKey,
  postGiveUp,
  postGuess,
  postJoker,
} from './dailyQueries'
import { loadGame, newGame, saveGame, type StoredGame } from './gameStorage'
import type { DailyGameInfo, DailyMovie, GameState, GiveUpResponse, Hints, Joker } from './types'

/** Partie à afficher, quelle que soit sa source (navigateur ou base). */
export interface GameView {
  guesses: StoredGame['guesses']
  status: StoredGame['status']
  score: number | null
  movie: DailyMovie | null
  hints: Hints
}

function withGiveUp<T extends { status: StoredGame['status']; score: number | null; movie: DailyMovie | null }>(
  game: T,
  response: GiveUpResponse,
): T {
  return { ...game, status: response.status, score: response.score, movie: response.movie }
}

function emptyState(): GameState {
  return { status: 'IN_PROGRESS', guesses: [], attempts: 0, score: null, movie: null }
}

function showError(error: unknown) {
  const reference = errorReference(error)
  const message = error instanceof ApiError ? error.message : 'Vérifie ta connexion et réessaie.'
  toast.error(message, reference ? { description: `Référence : ${reference}` } : undefined)
}

/**
 * Partie du jour. Anonyme : état dans le `localStorage` (clé = date de Paris renvoyée par le back), indices
 * redemandés au back d'après cet état. Connecté : partie enregistrée par le back, gardée dans le cache de la query du
 * jour. Les comparaisons sont toujours faites par le back. `day` : la clé de la query du jeu (`today` ou la date d'une
 * archive). Le composant qui l'utilise est remonté quand la date ou le compte change (`key`).
 */
export function useDailyGame(info: DailyGameInfo, loggedIn: boolean, day: string) {
  const infoKey = dailyGameKey(day)
  const queryClient = useQueryClient()
  const [local, setLocal] = useState<StoredGame>(() => loadGame(info.date) ?? newGame())
  // Essai à animer : seulement celui qu'on vient de faire, pas ceux relus du stockage ou de la base.
  const [revealedId, setRevealedId] = useState<number | null>(null)

  const anonymousHints = useQuery({
    ...anonymousHintsOptions(info.date, local.guesses.length, local.jokers),
    enabled: !loggedIn,
  })

  const server = info.game ?? emptyState()
  const game: GameView = loggedIn
    ? { ...server, hints: info.hints }
    : { ...local, hints: anonymousHints.data ?? info.hints }

  const updateLocal = (change: (game: StoredGame) => StoredGame) =>
    setLocal((previous) => {
      const next = change(previous)
      saveGame(info.date, next)
      return next
    })

  /** Indices renvoyés par le back pour le nouvel état anonyme : pas de relecture. */
  const cacheAnonymousHints = (attempts: number, jokers: Joker[], hints: Hints) =>
    queryClient.setQueryData(anonymousHintsKey(info.date, attempts, jokers), hints)

  const updateServer = (change: (game: GameState) => GameState, hints = info.hints) =>
    queryClient.setQueryData<typeof info>(infoKey, (current) =>
      current ? { ...current, hints, game: change(current.game ?? emptyState()) } : current,
    )

  const onFinished = () => void queryClient.invalidateQueries({ queryKey: myStatsKey })

  // Partie jouée ailleurs en même temps (autre appareil) : on relit l'état du back.
  const onError = (error: unknown) => {
    showError(error)
    if (loggedIn && error instanceof ApiError && error.status === 409) {
      void queryClient.invalidateQueries({ queryKey: infoKey })
    }
  }

  const guess = useMutation({
    mutationFn: (movie: DailyMovie) =>
      loggedIn
        ? postGuess(info.date, movie.tmdbId, [], [])
        : postGuess(info.date, movie.tmdbId, local.guesses.map((previous) => previous.movie.tmdbId), local.jokers),
    onSuccess: (response) => {
      setRevealedId(response.guess.movie.tmdbId)
      if (!loggedIn) {
        cacheAnonymousHints(response.attempts, local.jokers, response.hints)
        updateLocal((previous) => ({
          ...previous,
          guesses: [response.guess, ...previous.guesses],
          status: response.status,
          score: response.score,
          movie: response.movie,
        }))
        return
      }
      updateServer(
        (previous) => ({
          status: response.status,
          guesses: [response.guess, ...previous.guesses],
          attempts: response.attempts,
          score: response.score,
          movie: response.movie,
        }),
        response.hints,
      )
      if (response.status !== 'IN_PROGRESS') onFinished()
    },
    onError,
  })

  const takeJoker = useMutation({
    mutationFn: (joker: Joker) =>
      loggedIn
        ? postJoker(info.date, joker)
        : postJoker(info.date, joker, { attempts: local.guesses.length, jokers: local.jokers }),
    onSuccess: (hints, joker) => {
      if (loggedIn) {
        updateServer((previous) => previous, hints)
        return
      }
      const jokers = [...local.jokers, joker]
      cacheAnonymousHints(local.guesses.length, jokers, hints)
      updateLocal((previous) => ({ ...previous, jokers }))
    },
    onError,
  })

  const giveUp = useMutation({
    mutationFn: () => postGiveUp(info.date, loggedIn ? undefined : local.guesses.length),
    onSuccess: (response) => {
      if (loggedIn) {
        updateServer((previous) => withGiveUp(previous, response))
        onFinished()
      } else {
        updateLocal((previous) => withGiveUp(previous, response))
      }
    },
    onError,
  })

  /** Image d'un joker pris ; URL stable (le navigateur la garde en cache d'un essai à l'autre). */
  const jokerImage = (joker: Joker, unlockAt: number) =>
    jokerImageUrl(info.date, joker, loggedIn ? undefined : unlockAt)

  const guessedIds = new Set(game.guesses.map((previous) => previous.movie.tmdbId))

  return { game, guessedIds, revealedId, guess, giveUp, takeJoker, jokerImage }
}
