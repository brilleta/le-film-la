import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'
import { ApiError, errorReference } from '@/lib/api'
import { dailyGameKey, hintPosterUrl, myStatsKey, postGiveUp, postGuess } from './dailyQueries'
import { loadGame, newGame, saveGame, type StoredGame } from './gameStorage'
import type { DailyGameInfo, DailyMovie, GameState, GiveUpResponse, GuessResponse } from './types'

/** Partie à afficher, quelle que soit sa source (navigateur ou base). */
export interface GameView {
  guesses: StoredGame['guesses']
  status: StoredGame['status']
  score: number | null
  movie: DailyMovie | null
  hints: StoredGame['hints']
}

function withGuess(game: StoredGame, response: GuessResponse): StoredGame {
  const posterAttempts = { ...game.posterAttempts }
  if (response.hints.posterLevel >= 1) posterAttempts[1] ??= response.attempts
  if (response.hints.posterLevel >= 2) posterAttempts[2] ??= response.attempts
  return {
    guesses: [response.guess, ...game.guesses],
    status: response.status,
    score: response.score,
    movie: response.movie,
    hints: response.hints,
    posterAttempts,
  }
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
 * Partie du jour. Anonyme : état dans le `localStorage` (clé = date de Paris renvoyée par le back). Connecté :
 * partie enregistrée par le back, gardée dans le cache de la query du jour. Les comparaisons sont toujours faites
 * par le back. `day` : la clé de la query du jeu (`today` ou la date d'une archive). Le composant qui l'utilise est remonté quand la date ou le compte change (`key`).
 */
export function useDailyGame(info: DailyGameInfo, loggedIn: boolean, day: string) {
  const infoKey = dailyGameKey(day)
  const queryClient = useQueryClient()
  const [local, setLocal] = useState<StoredGame>(() => loadGame(info.date) ?? newGame(info.hints))
  // Essai à animer : seulement celui qu'on vient de faire, pas ceux relus du stockage ou de la base.
  const [revealedId, setRevealedId] = useState<number | null>(null)

  const server = info.game ?? emptyState()
  const game: GameView = loggedIn ? { ...server, hints: info.hints } : local

  const updateLocal = (change: (game: StoredGame) => StoredGame) =>
    setLocal((previous) => {
      const next = change(previous)
      saveGame(info.date, next)
      return next
    })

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
      postGuess(info.date, movie.tmdbId, loggedIn ? [] : local.guesses.map((previous) => previous.movie.tmdbId)),
    onSuccess: (response) => {
      setRevealedId(response.guess.movie.tmdbId)
      if (!loggedIn) {
        updateLocal((previous) => withGuess(previous, response))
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

  /** URL de l'affiche floutée du niveau débloqué, stable d'un essai à l'autre (le navigateur la garde en cache). */
  const posterSrc = (level: 1 | 2) => {
    if (loggedIn) return hintPosterUrl(info.date, level)
    const attempts = local.posterAttempts[level]
    return attempts === undefined ? null : hintPosterUrl(info.date, level, attempts)
  }

  const guessedIds = new Set(game.guesses.map((previous) => previous.movie.tmdbId))

  return { game, guessedIds, revealedId, guess, giveUp, posterSrc }
}
