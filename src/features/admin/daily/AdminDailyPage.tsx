import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Dices, Eye, EyeOff, Film, Pencil } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { ErrorState } from '@/components/ErrorState'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { GuessInput } from '@/features/daily/GuessInput'
import { pageItemVariants } from '@/lib/motion'
import { posterUrl } from '@/lib/tmdb/images'
import { AdminNav } from '../AdminNav'
import { adminDailyOptions, useSetDailyMovie } from './adminDailyQueries'
import type { AdminDailyDay } from './types'

const dayFormat = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
const percent = new Intl.NumberFormat('fr-FR', { style: 'percent', maximumFractionDigits: 0 })
const decimal = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 })

const formatDay = (date: string) => dayFormat.format(new Date(`${date}T00:00:00Z`))

/**
 * Programme du film du jour : jours à venir modifiables, derniers jours avec leurs statistiques. Les films sont masqués
 * par défaut (l'admin joue aussi) : tous d'un coup avec le bouton de l'en-tête, ou un seul en cliquant sur sa case.
 */
export function AdminDailyPage() {
  const { data, error, refetch } = useQuery(adminDailyOptions())
  const [editing, setEditing] = useState<AdminDailyDay | null>(null)
  const [showAll, setShowAll] = useState(false)
  const [shown, setShown] = useState<ReadonlySet<string>>(new Set())
  const isShown = (day: AdminDailyDay) => showAll || shown.has(day.date)
  const show = (day: AdminDailyDay) => setShown((previous) => new Set(previous).add(day.date))
  const toggleAll = () => {
    setShowAll((previous) => !previous)
    setShown(new Set())
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8">
      <motion.header variants={pageItemVariants} className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1">
          <h1 className="font-heading text-3xl font-bold tracking-tight">Film du jour</h1>
          <p className="text-sm text-muted-foreground">
            Programme des 30 prochains jours et bilan des 30 derniers. Le film d'aujourd'hui et des jours passés ne change
            plus.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 md:flex-col md:items-end">
          <Button variant="outline" size="sm" className="glass" aria-pressed={showAll} onClick={toggleAll}>
            {showAll ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
            {showAll ? 'Masquer les films' : 'Afficher les films'}
          </Button>
          <AdminNav />
        </div>
      </motion.header>

      {error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : !data ? (
        <Skeleton className="h-96 w-full rounded-2xl" />
      ) : (
        <>
          <motion.section variants={pageItemVariants} className="glass rounded-2xl p-4 sm:p-6" aria-labelledby="upcoming-heading">
            <h2 id="upcoming-heading" className="mb-1 font-heading text-lg font-semibold">
              À venir
            </h2>
            <p className="mb-4 text-sm text-muted-foreground">
              Les films sont tirés 7 jours à l'avance. Un jour sans film est tiré automatiquement, sauf si tu en imposes un.
            </p>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Jour</TableHead>
                  <TableHead>Film</TableHead>
                  <TableHead>Source</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.upcoming.map((day) => (
                  <TableRow key={day.date}>
                    <DayCell day={day} />
                    <TableCell>
                      <MovieCell day={day} shown={isShown(day)} onShow={() => show(day)} />
                    </TableCell>
                    <TableCell>
                      <SourceBadge day={day} />
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" onClick={() => setEditing(day)}>
                        <Pencil aria-hidden="true" />
                        Changer
                      </Button>
                      {day.source === 'ADMIN' && <ResetButton date={day.date} />}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </motion.section>

          <motion.section variants={pageItemVariants} className="glass rounded-2xl p-4 sm:p-6" aria-labelledby="past-heading">
            <h2 id="past-heading" className="mb-4 font-heading text-lg font-semibold">
              Derniers jours
            </h2>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Jour</TableHead>
                  <TableHead>Film</TableHead>
                  <TableHead className="text-right">Parties</TableHead>
                  <TableHead className="text-right">Ont trouvé</TableHead>
                  <TableHead className="text-right">Essais moyens</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.past.map((day) => (
                  <TableRow key={day.date}>
                    <DayCell day={day} today={day.date === data.today} />
                    <TableCell>
                      <MovieCell day={day} shown={isShown(day)} onShow={() => show(day)} />
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{day.stats?.played ?? 0}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {day.stats && day.stats.played > 0 ? percent.format(day.stats.winRate) : '–'}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {day.stats?.averageGuesses == null ? '–' : decimal.format(day.stats.averageGuesses)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </motion.section>
        </>
      )}

      <ForceMovieSheet day={editing} shown={editing !== null && isShown(editing)} onClose={() => setEditing(null)} />
    </div>
  )
}

function DayCell({ day, today = false }: { day: AdminDailyDay; today?: boolean }) {
  return (
    <TableCell className="whitespace-nowrap">
      <span className="font-heading font-bold text-primary tabular-nums">#{day.number}</span>{' '}
      <span className="text-muted-foreground first-letter:uppercase">{today ? "Aujourd'hui" : formatDay(day.date)}</span>
    </TableCell>
  )
}

function MovieCell({ day, shown, onShow }: { day: AdminDailyDay; shown: boolean; onShow: () => void }) {
  if (!day.movie) return <span className="text-sm text-muted-foreground">Pas encore tiré</span>
  if (!shown) {
    return (
      <button
        type="button"
        onClick={onShow}
        className="group flex items-center gap-3 rounded-md text-left text-sm text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        aria-label={`Afficher le film du ${formatDay(day.date)}`}
      >
        <span className="flex h-12 w-8 items-center justify-center rounded bg-white/8">
          <EyeOff className="size-4" aria-hidden="true" />
        </span>
        <span>
          Film masqué <span className="underline-offset-4 group-hover:underline">· Afficher</span>
        </span>
      </button>
    )
  }
  const poster = posterUrl(day.movie.posterPath, 'w185')
  return (
    <Link to="/movie/$id" params={{ id: String(day.movie.tmdbId) }} className="flex items-center gap-3 hover:underline">
      {poster ? (
        <img src={poster} alt="" className="h-12 w-8 rounded object-cover" />
      ) : (
        <span className="flex h-12 w-8 items-center justify-center rounded bg-muted">
          <Film className="size-4 text-muted-foreground" aria-hidden="true" />
        </span>
      )}
      <span className="font-medium">
        {day.movie.title ?? `TMDB ${day.movie.tmdbId}`}
        {day.movie.year && <span className="font-normal text-muted-foreground"> ({day.movie.year})</span>}
      </span>
    </Link>
  )
}

function SourceBadge({ day }: { day: AdminDailyDay }) {
  if (!day.source) return <span className="text-sm text-muted-foreground">–</span>
  return day.source === 'ADMIN' ? <Badge>Imposé</Badge> : <Badge variant="secondary">Tirage</Badge>
}

function ResetButton({ date }: { date: string }) {
  const setMovie = useSetDailyMovie()
  return (
    <Button variant="ghost" size="sm" disabled={setMovie.isPending} onClick={() => setMovie.mutate({ date, tmdbId: null })}>
      <Dices aria-hidden="true" />
      Tirage auto
    </Button>
  )
}

function ForceMovieSheet({ day, shown, onClose }: { day: AdminDailyDay | null; shown: boolean; onClose: () => void }) {
  const setMovie = useSetDailyMovie()
  return (
    <Sheet open={day !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="glass w-full gap-0 overflow-y-auto border-l-white/10 sm:max-w-lg">
        {day && (
          <>
            <SheetHeader>
              <SheetTitle className="font-heading text-xl">
                Film du jour #{day.number} · {formatDay(day.date)}
              </SheetTitle>
              <SheetDescription>
                {day.movie?.title && shown ? `Prévu : ${day.movie.title}. ` : ''}Cherche le film à imposer ce jour-là.
              </SheetDescription>
            </SheetHeader>
            <div className="px-4 pb-6">
              <GuessInput
                guessedIds={new Set(day.movie && shown ? [day.movie.tmdbId] : [])}
                pending={setMovie.isPending}
                onGuess={(movie) => setMovie.mutate({ date: day.date, tmdbId: movie.tmdbId }, { onSuccess: onClose })}
                placeholder="Titre du film…"
              />
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
