import type { Criterion, CriterionKey, CriterionStatus, Direction } from './types'

export const criterionLabels: Record<CriterionKey, string> = {
  YEAR: 'Année',
  GENRES: 'Genres',
  DIRECTORS: 'Réalisation',
  CAST: 'Acteurs',
  COUNTRIES: 'Pays',
  LANGUAGE: 'Langue',
  RUNTIME: 'Durée',
  RATING: 'Note TMDB',
  REVENUE: 'Box-office',
  COMPOSER: 'Musique',
  WRITERS: 'Scénario',
  STUDIOS: 'Studios',
  COLLECTION: 'Saga',
}

/** Critères dont les valeurs sont des personnes : affichées avec leur photo. */
export const peopleCriteria = new Set<CriterionKey>(['DIRECTORS', 'CAST', 'COMPOSER', 'WRITERS'])

/**
 * Couleurs des tuiles sur le fond sombre : vert, orange, gris, et pointillés pour l'inconnu. Chaque statut a aussi une
 * icône et un libellé lu par les lecteurs d'écran : la couleur n'est jamais seule à porter l'information.
 */
export const statusMeta: Record<CriterionStatus, { label: string; className: string }> = {
  CORRECT: { label: 'Correct', className: 'border-emerald-400/50 bg-emerald-700/90 text-white' },
  PARTIAL: { label: 'Proche', className: 'border-amber-300/60 bg-amber-400/90 text-amber-950' },
  WRONG: { label: 'Faux', className: 'border-white/10 bg-white/8 text-foreground' },
  UNKNOWN: { label: 'Inconnu', className: 'border-dashed border-white/25 bg-transparent text-muted-foreground' },
}

/** Ce que dit la flèche, critère par critère. */
const directionWords: Partial<Record<CriterionKey, Record<Direction, string>>> = {
  YEAR: { HIGHER: 'plus récent', LOWER: 'plus ancien' },
  RUNTIME: { HIGHER: 'plus long', LOWER: 'plus court' },
  RATING: { HIGHER: 'mieux noté', LOWER: 'moins bien noté' },
  REVENUE: { HIGHER: 'plus rentable', LOWER: 'moins rentable' },
}

export function directionLabel(key: CriterionKey, direction: Direction) {
  const words = directionWords[key]?.[direction]
  return words ? `Le film du jour est ${words}` : ''
}

const languageNames = new Intl.DisplayNames(['fr'], { type: 'language' })
const regionNames = new Intl.DisplayNames(['fr'], { type: 'region' })
const revenueFormat = new Intl.NumberFormat('fr-FR', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
})
const ratingFormat = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

function displayName(names: Intl.DisplayNames, code: string) {
  try {
    return names.of(code) ?? code
  } catch {
    return code
  }
}

/** Drapeau emoji à partir du code pays ISO (deux lettres). */
export function flag(code: string) {
  if (!/^[A-Z]{2}$/.test(code)) return ''
  return String.fromCodePoint(...[...code].map((letter) => 0x1f1e6 + letter.charCodeAt(0) - 65))
}

export const countryName = (code: string) => displayName(regionNames, code)
export const languageName = (code: string) => capitalize(displayName(languageNames, code))
export const formatRevenue = (dollars: number) => revenueFormat.format(dollars)
/** `tenths` : note en dixièmes (73 → « 7,3 »). */
export const formatRating = (tenths: number) => ratingFormat.format(tenths / 10)

/** Valeur principale d'une tuile (critères à une valeur) ; null pour les critères en liste. */
export function formatValue(criterion: Criterion): string | null {
  const { key, value } = criterion
  if (value === null) return null
  switch (key) {
    case 'RUNTIME':
      return `${value} min`
    case 'RATING':
      return ratingFormat.format(Number(value))
    case 'REVENUE':
      return formatRevenue(Number(value))
    case 'LANGUAGE':
      return languageName(value)
    default:
      return value
  }
}

/** Texte des tuiles sans valeur à montrer. */
export function emptyText(criterion: Criterion) {
  if (criterion.status === 'UNKNOWN') return 'Inconnu'
  switch (criterion.key) {
    case 'CAST':
    case 'WRITERS':
    case 'STUDIOS':
      return 'Aucun en commun'
    case 'COLLECTION':
      return 'Pas de saga'
    default:
      return '—'
  }
}
