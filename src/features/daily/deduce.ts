import type { Criterion, CriterionKey, Direction, GuessResult } from './types'

/**
 * Seuils de comparaison du back (`daily.compare.*` dans application.properties) : à garder alignés, ils servent à
 * déduire des fourchettes. Années, minutes et dixièmes de note sont des entiers ; le box-office est un écart relatif.
 */
const THRESHOLDS = {
  YEAR: { correct: 0, partial: 3 },
  RUNTIME: { correct: 5, partial: 15 },
  RATING: { correct: 3, partial: 10 },
  REVENUE: { correct: 0.1, partial: 0.5 },
} as const

/** Ordre d'affichage de la fiche, celui des tuiles. */
const ORDER: CriterionKey[] = [
  'YEAR', 'GENRES', 'DIRECTORS', 'CAST', 'COUNTRIES', 'LANGUAGE', 'RUNTIME', 'RATING', 'REVENUE', 'COMPOSER',
  'WRITERS', 'STUDIOS', 'COLLECTION',
]

/** Bornes incluses ; null : pas de borne de ce côté. */
export interface Range {
  lo: number | null
  hi: number | null
}

export interface Found {
  label: string
  image?: string
}

/**
 * Ce qu'on sait du film mystère pour un critère. `known` : valeur certaine ; `partial` : piste (fourchette,
 * éléments en commun) ; `none` : rien encore.
 */
export interface Deduction {
  key: CriterionKey
  level: 'known' | 'partial' | 'none'
  /** Critères numériques (année, durée, note en dixièmes, box-office en dollars). */
  range: Range | null
  /** Langue ou saga confirmée (code de langue, nom de saga). */
  value: string | null
  /** Éléments confirmés (genres, pays, personnes, studios). */
  found: Found[]
  /** Valeurs écartées : genres, pays, langues ou sagas que le film mystère n'a pas. */
  excluded: string[]
}

type Step = { correct: number; partial: number }

/** Fourchette entière donnée par un essai (valeur `v`) : la flèche dit de quel côté, le statut à quelle distance. */
function integerBound(v: number, status: Criterion['status'], direction: Direction | null, t: Step): Range | null {
  if (status === 'UNKNOWN') return null
  if (direction === null) return status === 'CORRECT' ? { lo: v, hi: v } : null
  const up = direction === 'HIGHER'
  switch (status) {
    case 'CORRECT':
      return up ? { lo: v + 1, hi: v + t.correct } : { lo: v - t.correct, hi: v - 1 }
    case 'PARTIAL':
      return up ? { lo: v + t.correct + 1, hi: v + t.partial } : { lo: v - t.partial, hi: v - t.correct - 1 }
    default:
      return up ? { lo: v + t.partial + 1, hi: null } : { lo: null, hi: v - t.partial - 1 }
  }
}

/**
 * Box-office : l'écart est relatif au film mystère (|m − g| / m). Plus rentable : 1 − g/m ≤ seuil, donc
 * m ≤ g / (1 − seuil) ; moins rentable : g/m − 1 ≤ seuil, donc m ≥ g / (1 + seuil).
 */
function revenueBound(g: number, status: Criterion['status'], direction: Direction | null): Range | null {
  const { correct, partial } = THRESHOLDS.REVENUE
  if (status === 'UNKNOWN') return null
  if (direction === null) return status === 'CORRECT' ? { lo: g, hi: g } : null
  if (direction === 'HIGHER') {
    switch (status) {
      case 'CORRECT':
        return { lo: g, hi: g / (1 - correct) }
      case 'PARTIAL':
        return { lo: g / (1 - correct), hi: g / (1 - partial) }
      default:
        return { lo: g / (1 - partial), hi: null }
    }
  }
  switch (status) {
    case 'CORRECT':
      return { lo: g / (1 + correct), hi: g }
    case 'PARTIAL':
      return { lo: g / (1 + partial), hi: g / (1 + correct) }
    default:
      return { lo: null, hi: g / (1 + partial) }
  }
}

function intersect(a: Range, b: Range): Range {
  return {
    lo: a.lo === null ? b.lo : b.lo === null ? a.lo : Math.max(a.lo, b.lo),
    hi: a.hi === null ? b.hi : b.hi === null ? a.hi : Math.min(a.hi, b.hi),
  }
}

function numericValue(criterion: Criterion): number | null {
  if (criterion.value === null) return null
  const number = Number(criterion.value)
  if (!Number.isFinite(number)) return null
  return criterion.key === 'RATING' ? Math.round(number * 10) : number
}

function deduceRange(key: CriterionKey, criteria: Criterion[]): Deduction {
  let range: Range = { lo: null, hi: null }
  for (const criterion of criteria) {
    const v = numericValue(criterion)
    if (v === null) continue
    const bound = key === 'REVENUE'
      ? revenueBound(v, criterion.status, criterion.direction)
      : integerBound(v, criterion.status, criterion.direction, THRESHOLDS[key as 'YEAR' | 'RUNTIME' | 'RATING'])
    if (bound) range = intersect(range, bound)
  }
  // Fourchette vide : données TMDB modifiées entre deux essais ; mieux vaut ne rien affirmer
  if (range.lo !== null && range.hi !== null && range.lo > range.hi) return empty(key)
  const bounded = range.lo !== null || range.hi !== null
  const exact = range.lo !== null && range.lo === range.hi
  return { ...empty(key), level: exact ? 'known' : bounded ? 'partial' : 'none', range: bounded ? range : null }
}

const PEOPLE_FOUND_IS_KNOWN = new Set<CriterionKey>(['DIRECTORS', 'COMPOSER'])
const ALL_ITEMS_SHOWN = new Set<CriterionKey>(['GENRES', 'COUNTRIES'])

function deduceList(key: CriterionKey, criteria: Criterion[]): Deduction {
  const found = new Map<string, Found>()
  const excluded = new Set<string>()
  let complete = false
  for (const criterion of criteria) {
    if (criterion.status === 'UNKNOWN') continue
    if (criterion.status === 'CORRECT' && ALL_ITEMS_SHOWN.has(key)) complete = true
    for (const item of criterion.items) {
      if (item.common) {
        const previous = found.get(item.label)
        found.set(item.label, { label: item.label, image: item.image ?? previous?.image })
      } else if (ALL_ITEMS_SHOWN.has(key)) {
        excluded.add(item.label)
      }
    }
  }
  const known = complete || (PEOPLE_FOUND_IS_KNOWN.has(key) && found.size > 0)
  return {
    ...empty(key),
    level: known ? 'known' : found.size > 0 ? 'partial' : 'none',
    found: [...found.values()],
    // Liste complète connue : les valeurs écartées n'apprennent plus rien
    excluded: known ? [] : [...excluded].filter((label) => !found.has(label)),
  }
}

/** Langue et saga : une valeur juste la révèle, une fausse l'écarte. */
function deduceValue(key: CriterionKey, criteria: Criterion[]): Deduction {
  let value: string | null = null
  const excluded = new Set<string>()
  for (const criterion of criteria) {
    if (criterion.value === null) continue
    if (criterion.status === 'CORRECT') value = criterion.value
    else if (criterion.status === 'WRONG') excluded.add(criterion.value)
  }
  return {
    ...empty(key),
    level: value !== null ? 'known' : 'none',
    value,
    excluded: value !== null ? [] : [...excluded],
  }
}

function empty(key: CriterionKey): Deduction {
  return { key, level: 'none', range: null, value: null, found: [], excluded: [] }
}

/** Fiche du film mystère déduite de tous les essais, critère par critère (ordre des tuiles). */
export function deduce(guesses: GuessResult[]): Deduction[] {
  return ORDER.map((key) => {
    const criteria = guesses.flatMap((guess) => guess.criteria.filter((criterion) => criterion.key === key))
    switch (key) {
      case 'YEAR':
      case 'RUNTIME':
      case 'RATING':
      case 'REVENUE':
        return deduceRange(key, criteria)
      case 'LANGUAGE':
      case 'COLLECTION':
        return deduceValue(key, criteria)
      default:
        return deduceList(key, criteria)
    }
  })
}
