import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Dices, Film, Pencil } from 'lucide-react'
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

/** Programme du film du jour : jours à venir modifiables, derniers jours avec leurs statistiques. */
export function AdminDailyPage() {
  const { data, error, refetch } = useQuery(adminDailyOptions())
  const [editing, setEditing] = useState<AdminDailyDay | null>(null)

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
        <AdminNav />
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
                      <MovieCell day={day} />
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
                      <MovieCell day={day} />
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

      <ForceMovieSheet day={editing} onClose={() => setEditing(null)} />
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

function MovieCell({ day }: { day: AdminDailyDay }) {
  if (!day.movie) return <span className="text-sm text-muted-foreground">Pas encore tiré</span>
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

function ForceMovieSheet({ day, onClose }: { day: AdminDailyDay | null; onClose: () => void }) {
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
                {day.movie?.title ? `Prévu : ${day.movie.title}. ` : ''}Cherche le film à imposer ce jour-là.
              </SheetDescription>
            </SheetHeader>
            <div className="px-4 pb-6">
              <GuessInput
                guessedIds={new Set(day.movie ? [day.movie.tmdbId] : [])}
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
