import { z } from 'zod'
import type { DailyMovie, GameStatus, GuessResult, Hints } from './types'

/** Partie d'un joueur anonyme, gardée dans son navigateur (une clé par jour de jeu). */
export interface StoredGame {
  /** Le plus récent en premier. */
  guesses: GuessResult[]
  status: GameStatus
  score: number | null
  /** Film du jour, connu seulement une fois la partie terminée. */
  movie: DailyMovie | null
  hints: Hints
  /** Nombre d'essais au moment où chaque niveau d'affiche a été débloqué : l'URL de l'image reste stable. */
  posterAttempts: { 1?: number; 2?: number }
}

const STORAGE_PREFIX = 'le-film-la:daily:'

export const storageKey = (date: string) => `${STORAGE_PREFIX}${date}`

const movieSchema = z.object({
  tmdbId: z.number(),
  title: z.string(),
  year: z.number().nullable(),
  posterPath: z.string().nullable(),
})

const hintsSchema = z.object({
  tagline: z.string().nullable(),
  posterLevel: z.union([z.literal(0), z.literal(1), z.literal(2)]),
  nextHintAt: z.number().nullable(),
})

const storedGameSchema = z.object({
  guesses: z.array(
    z.object({
      movie: movieSchema,
      found: z.boolean(),
      criteria: z.array(
        z.object({
          key: z.enum([
            'YEAR', 'GENRES', 'DIRECTORS', 'CAST', 'COUNTRIES', 'LANGUAGE', 'RUNTIME', 'RATING', 'REVENUE', 'COMPOSER',
            'WRITERS', 'STUDIOS', 'COLLECTION',
          ]),
          status: z.enum(['CORRECT', 'PARTIAL', 'WRONG', 'UNKNOWN']),
          direction: z.enum(['HIGHER', 'LOWER']).nullable(),
          value: z.string().nullable(),
          items: z.array(z.object({ label: z.string(), common: z.boolean(), image: z.string().optional() })),
        }),
      ),
    }),
  ),
  status: z.enum(['IN_PROGRESS', 'WON', 'GAVE_UP']),
  score: z.number().nullable(),
  movie: movieSchema.nullable(),
  hints: hintsSchema,
  posterAttempts: z.object({ 1: z.number().optional(), 2: z.number().optional() }),
})

export function newGame(hints: Hints): StoredGame {
  return { guesses: [], status: 'IN_PROGRESS', score: null, movie: null, hints, posterAttempts: {} }
}

/** Partie enregistrée pour ce jour ; null si aucune ou illisible (stockage modifié à la main, ancien format). */
export function loadGame(date: string): StoredGame | null {
  try {
    const raw = localStorage.getItem(storageKey(date))
    if (!raw) return null
    const parsed = storedGameSchema.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : null
  } catch {
    // Stockage indisponible (navigation privée stricte) ou JSON invalide : partie neuve.
    return null
  }
}

export function removeGame(date: string) {
  try {
    localStorage.removeItem(storageKey(date))
  } catch {
    // Stockage indisponible : rien à retirer.
  }
}

export function saveGame(date: string, game: StoredGame) {
  try {
    localStorage.setItem(storageKey(date), JSON.stringify(game))
  } catch {
    // Stockage plein ou refusé : la partie continue, elle ne survivra simplement pas au rechargement.
  }
}
