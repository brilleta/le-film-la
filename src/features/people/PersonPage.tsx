import { useSuspenseQuery } from '@tanstack/react-query'
import { getRouteApi } from '@tanstack/react-router'
import { User } from 'lucide-react'
import { LayoutGroup, motion } from 'motion/react'
import { useEffect, useId, useMemo, useState } from 'react'
import { BackButton } from '@/components/BackButton'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { MediaGrid } from '@/features/search/MediaGrid'
import { personOptions } from '@/lib/api'
import { movieContentVariants, pageItemVariants } from '@/lib/motion'
import { profileUrl } from '@/lib/tmdb/images'
import type { TmdbPerson } from '@/lib/tmdb/types'
import { actingCredits, crewCredits, type FilmographyEntry } from './filmography'
import { birthLine, deathLine, departmentLabel } from './personFacts'
import { filterAndSort, PERSON_KINDS, PERSON_SORTS, type PersonSearch } from './personSearch'

/** Au-delà, la filmographie se replie : certaines carrières dépassent la centaine de titres. */
const INITIAL_CREDITS = 20
const LONG_BIOGRAPHY = 600

const route = getRouteApi('/person/$id')

const kindLabels: Record<PersonSearch['kind'], string> = { all: 'Tout', movie: 'Films', tv: 'Séries' }
const sortLabels: Record<PersonSearch['sort'], string> = { popular: 'Les plus connus', recent: 'Récents', oldest: 'Anciens' }

export function PersonPage({ id }: { id: number }) {
  const { data: person } = useSuspenseQuery(personOptions(id))
  const acting = useMemo(() => actingCredits(person.combined_credits.cast), [person])
  const crew = useMemo(() => crewCredits(person.combined_credits.crew), [person])
  // Une réalisatrice ou un scénariste est d'abord connu pour son travail derrière la caméra.
  const crewFirst = person.known_for_department !== 'Acting' && crew.length > 0
  const search = route.useSearch()
  const hasCredits = acting.length > 0 || crew.length > 0
  const sections = [
    { id: 'acting', title: 'Devant la caméra', entries: filterAndSort(acting, search) },
    { id: 'crew', title: 'Derrière la caméra', entries: filterAndSort(crew, search) },
  ].filter((section) => section.entries.length > 0)
  if (crewFirst) sections.reverse()

  useEffect(() => {
    document.title = `${person.name} · Mais Si ! Le film là !`
    return () => {
      document.title = 'Mais Si ! Le film là !'
    }
  }, [person.name])

  return (
    <motion.div variants={movieContentVariants} className="mx-auto w-full max-w-6xl space-y-8 px-4 py-8">
      <motion.div variants={pageItemVariants}>
        <BackButton />
      </motion.div>
      <PersonHero person={person} />
      {hasCredits && (
        <motion.div variants={pageItemVariants}>
          <FilmographyFilters search={search} />
        </motion.div>
      )}
      {hasCredits && sections.length === 0 && (
        <p className="text-center text-sm text-muted-foreground">Aucun titre de ce type.</p>
      )}
      {sections.map((section, index) => (
        <motion.div key={section.id} variants={pageItemVariants}>
          {/* Un titre peut figurer dans les deux sections (acteur et réalisateur) : seule la première
              garde les layoutId du vol de poster, la seconde est isolée dans son propre groupe. */}
          <LayoutGroup id={index === 0 ? undefined : section.id}>
            <Filmography id={section.id} title={section.title} entries={section.entries} />
          </LayoutGroup>
        </motion.div>
      ))}
    </motion.div>
  )
}

function PersonHero({ person }: { person: TmdbPerson }) {
  const photo = profileUrl(person.profile_path, 'h632')
  const department = departmentLabel(person)
  const facts = [birthLine(person), deathLine(person), person.place_of_birth].filter((fact) => fact !== null && fact !== '')

  return (
    <motion.section variants={pageItemVariants} className="flex flex-col gap-6 sm:flex-row sm:gap-8">
      <div className="glass aspect-2/3 w-40 shrink-0 self-center overflow-hidden rounded-2xl bg-muted sm:w-56 sm:self-start">
        {photo ? (
          <img src={photo} alt="" className="size-full object-cover" />
        ) : (
          <div className="flex size-full items-center justify-center text-muted-foreground">
            <User className="size-12" aria-hidden="true" />
          </div>
        )}
      </div>
      <div className="glass flex-1 space-y-4 rounded-2xl p-5 sm:p-6">
        <div className="space-y-2">
          <h1 className="font-heading text-3xl font-bold tracking-tight text-balance sm:text-4xl">{person.name}</h1>
          {department && <Badge variant="secondary">{department}</Badge>}
        </div>
        {facts.length > 0 && (
          <ul className="space-y-1 text-sm text-muted-foreground">
            {facts.map((fact) => (
              <li key={fact}>{fact}</li>
            ))}
          </ul>
        )}
        <Biography person={person} />
      </div>
    </motion.section>
  )
}

function Biography({ person }: { person: TmdbPerson }) {
  const [expanded, setExpanded] = useState(false)
  const textId = useId()
  const biography = person.biography.trim()
  if (!biography) return <p className="text-sm text-muted-foreground">Pas de biographie disponible.</p>

  const isLong = biography.length > LONG_BIOGRAPHY
  const inEnglish = person.biography_language === 'en'

  return (
    <div className="space-y-2">
      {inEnglish && (
        <Badge variant="outline" className="text-muted-foreground">
          Biographie en anglais
        </Badge>
      )}
      <div
        id={textId}
        lang={inEnglish ? 'en' : undefined}
        className={`space-y-3 text-sm leading-relaxed whitespace-pre-line ${isLong && !expanded ? 'line-clamp-6' : ''}`}
      >
        {biography}
      </div>
      {isLong && (
        <Button variant="link" size="sm" className="h-auto p-0" aria-expanded={expanded} aria-controls={textId} onClick={() => setExpanded(!expanded)}>
          {expanded ? 'Réduire' : 'Lire la suite'}
        </Button>
      )}
    </div>
  )
}

function Filmography({ id, title, entries }: { id: string; title: string; entries: FilmographyEntry[] }) {
  const [showAll, setShowAll] = useState(false)
  const visible = showAll ? entries : entries.slice(0, INITIAL_CREDITS)

  return (
    <section aria-labelledby={`${id}-heading`} className="space-y-3">
      <h2 id={`${id}-heading`} className="font-heading text-xl font-semibold">
        {title} <span className="text-base font-normal text-muted-foreground">({entries.length})</span>
      </h2>
      <MediaGrid results={visible} />
      {entries.length > INITIAL_CREDITS && (
        <div className="flex justify-center">
          <Button variant="outline" className="glass" onClick={() => setShowAll(!showAll)}>
            {showAll ? 'Afficher moins' : `Voir les ${entries.length} titres`}
          </Button>
        </div>
      )}
    </section>
  )
}

function FilmographyFilters({ search }: { search: PersonSearch }) {
  const navigate = route.useNavigate()
  // replace : changer de filtre ne doit pas empiler des entrées dans l'historique ; pas de remontée en haut de page.
  const update = (patch: Partial<PersonSearch>) =>
    void navigate({ search: (previous) => ({ ...previous, ...patch }), replace: true, resetScroll: false })

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Tabs value={search.kind} onValueChange={(value) => update({ kind: value as PersonSearch['kind'] })}>
        <TabsList className="glass rounded-xl" aria-label="Type de titre">
          {PERSON_KINDS.map((kind) => (
            <TabsTrigger key={kind} value={kind} className="h-8 rounded-lg px-3">
              {kindLabels[kind]}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <Tabs value={search.sort} onValueChange={(value) => update({ sort: value as PersonSearch['sort'] })}>
        <TabsList className="glass rounded-xl" aria-label="Tri">
          {PERSON_SORTS.map((sort) => (
            <TabsTrigger key={sort} value={sort} className="h-8 rounded-lg px-3">
              {sortLabels[sort]}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    </div>
  )
}
