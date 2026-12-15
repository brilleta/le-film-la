import type { CriterionStatus, GuessResult } from './types'

const EMOJI: Record<CriterionStatus, string> = { CORRECT: '🟩', PARTIAL: '🟧', WRONG: '⬛', UNKNOWN: '⬛' }

/** Au-delà, la grille est coupée : un message partagé reste lisible même après beaucoup d'essais. */
export const MAX_SHARED_LINES = 10

interface ShareInput {
  number: number
  /** Du plus récent au plus ancien, comme à l'écran. */
  guesses: GuessResult[]
  won: boolean
  archive: boolean
  /** Nombre de jokers pris. */
  jokers: number
  url: string
}

/**
 * Résultat à partager : une ligne d'emojis par essai (les 13 critères, dans l'ordre), sans le film ni les films
 * proposés. Les derniers essais sont gardés si la grille est coupée : la ligne gagnante reste visible.
 */
export function shareText({ number, guesses, won, archive, jokers, url }: ShareInput) {
  const attempts = guesses.length
  const essais = `${attempts} essai${attempts > 1 ? 's' : ''}`
  const outcome = won ? `trouvé en ${essais}` : `abandonné après ${essais}`
  const lines = [...guesses].reverse().map((guess) => guess.criteria.map((criterion) => EMOJI[criterion.status]).join(''))
  const hidden = lines.length - MAX_SHARED_LINES
  const grid = hidden > 0 ? [`… ${hidden} essai${hidden > 1 ? 's' : ''} avant`, ...lines.slice(hidden)] : lines
  const title = `Le film du jour #${number}${archive ? ' (archive)' : ''} – ${outcome}`
  const help = jokers > 0 ? [`🃏 ${jokers} joker${jokers > 1 ? 's' : ''}`] : []
  return [title, ...help, ...grid, url].join('\n')
}
