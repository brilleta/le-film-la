import type { TmdbPerson } from '@/lib/tmdb/types'

const dateFormat = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

/** Dates TMDB au format AAAA-MM-JJ, lues en UTC pour ne pas changer de jour selon le fuseau. */
function parseDate(value: string | null) {
  if (!value) return null
  const date = new Date(`${value}T00:00:00Z`)
  return Number.isNaN(date.getTime()) ? null : date
}

function age(from: Date, to: Date) {
  const years = to.getUTCFullYear() - from.getUTCFullYear()
  const birthdayPassed =
    to.getUTCMonth() > from.getUTCMonth() ||
    (to.getUTCMonth() === from.getUTCMonth() && to.getUTCDate() >= from.getUTCDate())
  return birthdayPassed ? years : years - 1
}

export function birthLine(person: TmdbPerson, today = new Date()) {
  const birth = parseDate(person.birthday)
  if (!birth) return null
  const death = parseDate(person.deathday)
  const born = `${person.gender === 1 ? 'Née' : 'Né'} le ${dateFormat.format(birth)}`
  return death ? born : `${born} (${age(birth, today)} ans)`
}

export function deathLine(person: TmdbPerson) {
  const birth = parseDate(person.birthday)
  const death = parseDate(person.deathday)
  if (!death) return null
  const died = `${person.gender === 1 ? 'Décédée' : 'Décédé'} le ${dateFormat.format(death)}`
  return birth ? `${died} (${age(birth, death)} ans)` : died
}

/** TMDB renvoie le métier principal en anglais, même en fr-FR. */
export function departmentLabel(person: Pick<TmdbPerson, 'known_for_department' | 'gender'>) {
  switch (person.known_for_department) {
    case 'Acting':
      return person.gender === 1 ? 'Actrice' : person.gender === 2 ? 'Acteur' : 'Interprétation'
    case 'Directing':
      return 'Réalisation'
    case 'Writing':
      return 'Scénario'
    case 'Production':
      return 'Production'
    case 'Sound':
      return 'Musique et son'
    case 'Camera':
      return 'Image'
    case 'Editing':
      return 'Montage'
    default:
      return null
  }
}
