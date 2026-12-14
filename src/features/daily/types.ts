/** Contrat de `/api/daily/**` (voir CLAUDE.md du back). */

export type CriterionKey =
  | 'YEAR'
  | 'GENRES'
  | 'DIRECTORS'
  | 'CAST'
  | 'COUNTRIES'
  | 'LANGUAGE'
  | 'RUNTIME'
  | 'RATING'
  | 'REVENUE'
  | 'COMPOSER'
  | 'WRITERS'
  | 'STUDIOS'
  | 'COLLECTION'

export type CriterionStatus = 'CORRECT' | 'PARTIAL' | 'WRONG' | 'UNKNOWN'

/** Le film du jour est plus récent / long / mieux noté / rentable (`HIGHER`) que l'essai, ou l'inverse. */
export type Direction = 'HIGHER' | 'LOWER'

export interface Criterion {
  key: CriterionKey
  status: CriterionStatus
  direction: Direction | null
  /** Valeur du film proposé (année, minutes, note, recettes en dollars, code de langue, saga). */
  value: string | null
  /** Valeurs du film proposé ; `common` : partagée avec le film du jour. */
  items: { label: string; common: boolean }[]
}

export interface DailyMovie {
  tmdbId: number
  title: string
  year: number | null
  posterPath: string | null
}

export interface Hints {
  tagline: string | null
  posterLevel: 0 | 1 | 2
  nextHintAt: number | null
}

export interface DailyGameInfo {
  number: number
  /** AAAA-MM-JJ, jour de jeu à Paris. */
  date: string
  hints: Hints
}

export interface GuessResult {
  movie: DailyMovie
  criteria: Criterion[]
  found: boolean
}

export type GameStatus = 'IN_PROGRESS' | 'WON' | 'GAVE_UP'

export interface GuessResponse {
  guess: GuessResult
  attempts: number
  hints: Hints
  status: GameStatus
  score: number | null
  movie: DailyMovie | null
}

export interface GiveUpResponse {
  status: 'GAVE_UP'
  score: 0
  movie: DailyMovie
}
