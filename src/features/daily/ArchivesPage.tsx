import { useInfiniteQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { CalendarDays, ChevronRight, Flag, PartyPopper, Play, Hourglass } from 'lucide-react'
import { motion } from 'motion/react'
import { ErrorState } from '@/components/ErrorState'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { pageItemVariants, pageVariants } from '@/lib/motion'
import { myGamesOptions } from './dailyQueries'
import type { ArchiveDay } from './types'

const dayFormat = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

function outcome(day: ArchiveDay) {
  const essais = `${day.attempts} essai${day.attempts > 1 ? 's' : ''}`
  switch (day.status) {
    case 'WON':
      return { icon: PartyPopper, text: `Trouvé en ${essais} · ${day.score} pts`, tone: 'text-emerald-400' }
    case 'GAVE_UP':
      return { icon: Flag, text: `Abandonné après ${essais}`, tone: 'text-muted-foreground' }
    case 'IN_PROGRESS':
      return { icon: Hourglass, text: `En cours · ${essais}`, tone: 'text-primary' }
    default:
      return { icon: Play, text: 'À jouer', tone: 'text-foreground' }
  }
}

/** Archives du joueur connecté : tous les jours passés, joués ou non, à rejouer hors série et statistiques. */
export function ArchivesPage() {
  const { data, error, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } = useInfiniteQuery(myGamesOptions())
  const days = data?.pages.flatMap((page) => page.days) ?? []

  return (
    <motion.div
      variants={pageVariants}
      initial="hidden"
      animate="visible"
      className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8"
    >
      <motion.header variants={pageItemVariants} className="flex flex-col gap-1">
        <h1 className="flex items-center gap-3 font-heading text-3xl font-bold tracking-tight">
          <CalendarDays className="size-7 text-primary" aria-hidden="true" />
          Archives du film du jour
        </h1>
        <p className="text-muted-foreground">
          Rejoue les jours passés. Une partie commencée après son jour ne compte ni dans ta série ni dans les
          statistiques.
        </p>
      </motion.header>

      {error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : !data ? (
        <div className="flex flex-col gap-2" aria-hidden="true">
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="h-16 w-full rounded-2xl" />
          ))}
        </div>
      ) : (
        <motion.ol variants={pageItemVariants} className="flex flex-col gap-2">
          {days.map((day, index) => {
            const { icon: Icon, text, tone } = outcome(day)
            const today = index === 0 && data.pages[0].days[0]?.date === day.date
            return (
              <li key={day.date}>
                <Link
                  to={today ? '/jeu' : '/jeu/$date'}
                  params={today ? undefined : { date: day.date }}
                  className="glass flex items-center gap-4 rounded-2xl px-4 py-3 transition-colors hover:border-primary/40"
                >
                  <span className="w-14 shrink-0 font-heading text-lg font-bold text-primary tabular-nums">#{day.number}</span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm font-medium first-letter:uppercase">
                      {today ? "Aujourd'hui" : dayFormat.format(new Date(`${day.date}T00:00:00Z`))}
                    </span>
                    <span className={`flex items-center gap-1.5 text-xs ${tone}`}>
                      <Icon className="size-3.5" aria-hidden="true" />
                      {text}
                      {day.archive && <span className="text-muted-foreground">· en archive</span>}
                    </span>
                  </span>
                  <ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" />
                </Link>
              </li>
            )
          })}
        </motion.ol>
      )}

      {hasNextPage && (
        <Button variant="outline" className="glass self-center" onClick={() => void fetchNextPage()} disabled={isFetchingNextPage}>
          Voir les jours précédents
        </Button>
      )}
    </motion.div>
  )
}
