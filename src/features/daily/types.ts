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
  /**
   * Valeurs du film proposé ; `common` : partagée avec le film du jour ; `image` : chemin TMDB de la photo d'une
   * personne (acteurs et équipe), absent sinon et dans les parties jouées avant son ajout.
   */
  items: { label: string; common: boolean; image?: string }[]
}

export interface DailyMovie {
  tmdbId: number
  title: string
  year: number | null
  posterPath: string | null
}

export type Joker =
  | 'TITLE'
  | 'KEYWORDS'
  | 'TAGLINE'
  | 'CHARACTERS'
  | 'FACE_BLURRED'
  | 'POSTER_BLURRED'
  | 'STILL'
  | 'FACE'
  | 'POSTER'

export interface JokerState {
  joker: Joker
  /** Points retirés au score d'une partie gagnée. */
  cost: number
  /** Nombre d'essais qui le débloque. */
  unlockAt: number
  /** Joker à avoir pris avant (version nette d'une image floue). */
  requires: Joker | null
  /** Indice servi en image (`/hints/images/{joker}`). */
  image: boolean
  unlocked: boolean
  used: boolean
  /** Faux si le film du jour n'a pas cette donnée : le joker ne peut pas être pris. */
  available: boolean
}

/** Jokers de la partie et indices révélés (chaque indice texte est null tant que son joker n'est pas pris). */
export interface Hints {
  /** Les 9, dans l'ordre des paliers. */
  jokers: JokerState[]
  /** Points déjà retirés par les jokers pris. */
  penalty: number
  nextUnlockAt: number | null
  /** Titre masqué : `_` par lettre ou chiffre, espaces et ponctuation gardés. */
  title: string | null
  /** Mots-clés TMDB (en anglais). */
  keywords: string[] | null
  tagline: string | null
  characters: string[] | null
}

export interface DailyGameInfo {
  number: number
  /** AAAA-MM-JJ, jour de jeu à Paris. */
  date: string
  hints: Hints
  /** Partie enregistrée du joueur connecté ; null pour un anonyme ou s'il n'a pas encore joué. */
  game: GameState | null
}

/** Partie d'un joueur connecté, telle que le back l'a enregistrée (elle fait foi). */
export interface GameState {
  status: GameStatus
  /** Du plus récent au plus ancien. */
  guesses: GuessResult[]
  attempts: number
  score: number | null
  /** Film du jour, seulement une fois la partie terminée. */
  movie: DailyMovie | null
}

/** Statistiques du joueur connecté, parties jouées le jour même (archives exclues). */
export interface PlayerStats {
  played: number
  won: number
  /** Entre 0 et 1. */
  winRate: number
  currentStreak: number
  bestStreak: number
  /** Victoires par nombre d'essais (clés : nombre d'essais). */
  distribution: Record<string, number>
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

/** Statistiques de tous les joueurs pour un jour (parties terminées le jour même). */
export interface DailyGlobalStats {
  date: string
  played: number
  won: number
  /** Entre 0 et 1. */
  winRate: number
  /** Essais moyens des gagnants ; null sans gagnant. */
  averageGuesses: number | null
  /** Victoires par nombre d'essais (clés : nombre d'essais). */
  distribution: Record<string, number>
}

/** Un jour de jeu vu par le joueur connecté (aucun film). */
export interface ArchiveDay {
  date: string
  number: number
  /** null : pas joué ce jour-là. */
  status: GameStatus | null
  attempts: number
  score: number | null
  /** Partie commencée après son jour : hors série et statistiques. */
  archive: boolean
}

export interface ArchivePage {
  /** Du plus récent au plus ancien. */
  days: ArchiveDay[]
  firstGameDate: string
}
