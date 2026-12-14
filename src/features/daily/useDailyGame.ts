import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'
import { ApiError, errorReference } from '@/lib/api'
import { postGiveUp, postGuess } from './dailyQueries'
import { loadGame, newGame, saveGame, type StoredGame } from './gameStorage'
import type { DailyGameInfo, DailyMovie, GiveUpResponse, GuessResponse } from './types'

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

function withGiveUp(game: StoredGame, response: GiveUpResponse): StoredGame {
  return { ...game, status: response.status, score: response.score, movie: response.movie }
}

function showError(error: unknown) {
  const reference = errorReference(error)
  const message = error instanceof ApiError ? error.message : 'Vérifie ta connexion et réessaie.'
  toast.error(message, reference ? { description: `Référence : ${reference}` } : undefined)
}

/**
 * Partie anonyme du jour : état dans le `localStorage` (clé = date de Paris renvoyée par le back), comparaisons
 * faites par le back. Le composant qui l'utilise est remonté à chaque changement de date (`key`).
 */
export function useDailyGame(info: DailyGameInfo) {
  const [game, setGame] = useState<StoredGame>(() => loadGame(info.date) ?? newGame(info.hints))
  // Essai à animer : seulement celui qu'on vient de faire, pas ceux relus du stockage.
  const [revealedId, setRevealedId] = useState<number | null>(null)

  const update = (change: (game: StoredGame) => StoredGame) =>
    setGame((previous) => {
      const next = change(previous)
      saveGame(info.date, next)
      return next
    })

  const guess = useMutation({
    mutationFn: (movie: DailyMovie) =>
      postGuess(info.date, movie.tmdbId, game.guesses.map((previous) => previous.movie.tmdbId)),
    onSuccess: (response) => {
      setRevealedId(response.guess.movie.tmdbId)
      update((previous) => withGuess(previous, response))
    },
    onError: showError,
  })

  const giveUp = useMutation({
    mutationFn: () => postGiveUp(info.date),
    onSuccess: (response) => update((previous) => withGiveUp(previous, response)),
    onError: showError,
  })

  const guessedIds = new Set(game.guesses.map((previous) => previous.movie.tmdbId))

  return { game, guessedIds, revealedId, guess, giveUp }
}
