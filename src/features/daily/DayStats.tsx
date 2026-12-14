import { useQuery } from '@tanstack/react-query'
import { Users } from 'lucide-react'
import { motion } from 'motion/react'
import { Skeleton } from '@/components/ui/skeleton'
import { pageItemVariants } from '@/lib/motion'
import { dailyStatsOptions } from './dailyQueries'
import type { DailyGlobalStats } from './types'

const percent = new Intl.NumberFormat('fr-FR', { style: 'percent', maximumFractionDigits: 0 })
const decimal = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 })

/** Part des gagnants du jour qui ont eu besoin de plus d'essais que le joueur. */
function fasterThan(stats: DailyGlobalStats, wonIn: number) {
  if (stats.won < 2) return null
  const slower = Object.entries(stats.distribution)
    .filter(([attempts]) => Number(attempts) > wonIn)
    .reduce((sum, [, count]) => sum + count, 0)
  return slower / stats.won
}

/** Statistiques de tous les joueurs du jour, en fin de partie (aucune information sur le film). */
export function DayStats({ date, wonIn }: { date: string; wonIn: number | null }) {
  const { data: stats, isPending, isError } = useQuery(dailyStatsOptions(date))

  if (isError) return null

  const faster = stats && wonIn !== null ? fasterThan(stats, wonIn) : null
  const tiles = stats
    ? [
        { label: 'Parties terminées', value: String(stats.played) },
        { label: 'Ont trouvé', value: percent.format(stats.winRate) },
        {
          label: 'Essais moyens des gagnants',
          value: stats.averageGuesses === null ? '–' : decimal.format(stats.averageGuesses),
        },
      ]
    : []

  return (
    <motion.section variants={pageItemVariants} className="glass rounded-2xl p-5 sm:p-6" aria-labelledby="day-stats-heading">
      <h2 id="day-stats-heading" className="mb-4 flex items-center gap-2 font-heading text-lg font-semibold">
        <Users className="size-5 text-primary" aria-hidden="true" />
        Les joueurs du jour
      </h2>
      {isPending ? (
        <Skeleton className="h-16 w-full" />
      ) : (
        <>
          <dl className="grid grid-cols-3 gap-2 text-center">
            {tiles.map((tile) => (
              <div key={tile.label} className="flex flex-col-reverse gap-0.5">
                <dt className="text-xs text-muted-foreground">{tile.label}</dt>
                <dd className="font-heading text-2xl font-bold tabular-nums">{tile.value}</dd>
              </div>
            ))}
          </dl>
          {faster !== null && (
            <p className="mt-4 text-center text-sm text-muted-foreground">
              Tu as trouvé plus vite que <span className="font-semibold text-foreground">{percent.format(faster)}</span>{' '}
              des gagnants du jour.
            </p>
          )}
        </>
      )}
    </motion.section>
  )
}
