import { useSuspenseQuery } from '@tanstack/react-query'
import { User } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useId, useMemo, useState } from 'react'
import { BackButton } from '@/components/BackButton'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { MediaGrid } from '@/features/search/MediaGrid'
import { personOptions } from '@/lib/api'
import { movieContentVariants, pageItemVariants } from '@/lib/motion'
import { profileUrl } from '@/lib/tmdb/images'
import type { TmdbPerson } from '@/lib/tmdb/types'
import { actingCredits, type FilmographyEntry } from './filmography'
import { birthLine, deathLine, departmentLabel } from './personFacts'

/** Au-delà, la filmographie se replie : certaines carrières dépassent la centaine de titres. */
const INITIAL_CREDITS = 20
const LONG_BIOGRAPHY = 600

export function PersonPage({ id }: { id: number }) {
  const { data: person } = useSuspenseQuery(personOptions(id))
  const credits = useMemo(() => actingCredits(person.combined_credits.cast), [person])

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
      {credits.length > 0 && (
        <motion.div variants={pageItemVariants}>
          <Filmography entries={credits} />
        </motion.div>
      )}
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

function Filmography({ entries }: { entries: FilmographyEntry[] }) {
  const [showAll, setShowAll] = useState(false)
  const visible = showAll ? entries : entries.slice(0, INITIAL_CREDITS)

  return (
    <section aria-labelledby="filmography-heading" className="space-y-3">
      <h2 id="filmography-heading" className="font-heading text-xl font-semibold">
        Filmographie <span className="text-base font-normal text-muted-foreground">({entries.length})</span>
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
