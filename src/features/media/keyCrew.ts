import { KEY_JOBS } from '@/lib/tmdb/jobs'
import type { MediaDetails, PersonRef } from '@/lib/tmdb/types'

export interface KeyCrewGroup {
  label: string
  people: PersonRef[]
}

/** Création (séries), réalisation, scénario… : une ligne par poste, chaque personne une seule fois par ligne. */
export function keyCrew(media: Pick<MediaDetails, 'credits' | 'createdBy'>): KeyCrewGroup[] {
  const groups = new Map<string, Map<number, PersonRef>>()
  const add = (label: string, person: PersonRef) => {
    const people = groups.get(label) ?? new Map<number, PersonRef>()
    people.set(person.id, { id: person.id, name: person.name })
    groups.set(label, people)
  }

  for (const creator of media.createdBy) add('Création', creator)
  const order = Object.values(KEY_JOBS)
  const crew = media.credits.crew
    .filter((member) => member.job in KEY_JOBS)
    .sort((a, b) => order.indexOf(KEY_JOBS[a.job]) - order.indexOf(KEY_JOBS[b.job]))
  for (const member of crew) add(KEY_JOBS[member.job], member)

  return [...groups].map(([label, people]) => ({ label, people: [...people.values()] }))
}
