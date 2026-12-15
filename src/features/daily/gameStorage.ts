import { z } from 'zod'
import type { DailyMovie, GameStatus, GuessResult, Joker } from './types'

/** Partie d'un joueur anonyme, gardée dans son navigateur (une clé par jour de jeu). */
export interface StoredGame {
  /** Le plus récent en premier. */
  guesses: GuessResult[]
  status: GameStatus
  score: number | null
  /** Film du jour, connu seulement une fois la partie terminée. */
  movie: DailyMovie | null
  /** Jokers pris, dans l'ordre ; les indices eux-mêmes sont redemandés au back. */
  jokers: Joker[]
}

const STORAGE_PREFIX = 'le-film-la:daily:'

export const storageKey = (date: string) => `${STORAGE_PREFIX}${date}`

const movieSchema = z.object({
  tmdbId: z.number(),
  title: z.string(),
  year: z.number().nullable(),
  posterPath: z.string().nullable(),
})

const jokerSchema = z.enum([
  'TITLE', 'KEYWORDS', 'TAGLINE', 'CHARACTERS', 'FACE_BLURRED', 'POSTER_BLURRED', 'STILL', 'FACE', 'POSTER',
])

/** Partie enregistrée avant les jokers : indices débloqués par paliers, repris en jokers. */
const legacySchema = z.object({
  hints: z.object({ tagline: z.string().nullable(), posterLevel: z.number() }).optional(),
})

function legacyJokers(raw: unknown): StoredGame['jokers'] {
  const legacy = legacySchema.safeParse(raw)
  const hints = legacy.success ? legacy.data.hints : undefined
  if (!hints) return []
  const jokers: StoredGame['jokers'] = hints.tagline ? ['TAGLINE'] : []
  if (hints.posterLevel >= 1) jokers.push('POSTER_BLURRED')
  if (hints.posterLevel >= 2) jokers.push('POSTER')
  return jokers
}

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
  jokers: z.array(jokerSchema).optional(),
})

export function newGame(): StoredGame {
  return { guesses: [], status: 'IN_PROGRESS', score: null, movie: null, jokers: [] }
}

/** Partie enregistrée pour ce jour ; null si aucune ou illisible (stockage modifié à la main, ancien format). */
export function loadGame(date: string): StoredGame | null {
  try {
    const raw = localStorage.getItem(storageKey(date))
    if (!raw) return null
    const json: unknown = JSON.parse(raw)
    const parsed = storedGameSchema.safeParse(json)
    if (!parsed.success) return null
    return { ...parsed.data, jokers: parsed.data.jokers ?? legacyJokers(json) }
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
