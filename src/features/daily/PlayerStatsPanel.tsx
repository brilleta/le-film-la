import { useQuery } from '@tanstack/react-query'
import { BarChart3 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { myStatsOptions } from './dailyQueries'
import type { PlayerStats } from './types'

/** Au-delà, les parties sont regroupées : la répartition reste lisible avec des essais illimités. */
const LAST_BUCKET = 10

const percent = new Intl.NumberFormat('fr-FR', { style: 'percent', maximumFractionDigits: 0 })

function buckets(distribution: PlayerStats['distribution']) {
  const counts = Array.from({ length: LAST_BUCKET }, () => 0)
  for (const [attempts, count] of Object.entries(distribution)) {
    counts[Math.min(Number(attempts), LAST_BUCKET) - 1] += count
  }
  return counts.map((count, index) => ({ label: index + 1 === LAST_BUCKET ? `${LAST_BUCKET}+` : String(index + 1), count }))
}

/** Statistiques du joueur connecté : chiffres clés et répartition des victoires par nombre d'essais. */
export function PlayerStatsPanel({ highlight }: { highlight?: number }) {
  const { data: stats, isPending, isError } = useQuery(myStatsOptions())

  if (isPending) return <Skeleton className="h-64 w-full rounded-2xl" />
  if (isError) return <p className="text-sm text-muted-foreground">Tes statistiques ne sont pas disponibles pour le moment.</p>

  const rows = buckets(stats.distribution)
  const max = Math.max(1, ...rows.map((row) => row.count))
  const highlighted = highlight === undefined ? null : Math.min(highlight, LAST_BUCKET) - 1
  const tiles = [
    { label: 'Parties', value: String(stats.played) },
    { label: 'Victoires', value: percent.format(stats.winRate) },
    { label: 'Série', value: String(stats.currentStreak) },
    { label: 'Record', value: String(stats.bestStreak) },
  ]

  return (
    <div className="flex flex-col gap-5">
      <dl className="grid grid-cols-4 gap-2 text-center">
        {tiles.map((tile) => (
          <div key={tile.label} className="flex flex-col-reverse gap-0.5">
            <dt className="text-xs text-muted-foreground">{tile.label}</dt>
            <dd className="font-heading text-2xl font-bold tabular-nums">{tile.value}</dd>
          </div>
        ))}
      </dl>

      <figure className="flex flex-col gap-2">
        <figcaption className="text-sm font-medium">Victoires selon le nombre d'essais</figcaption>
        {stats.won === 0 ? (
          <p className="text-sm text-muted-foreground">Ta première victoire s'affichera ici.</p>
        ) : (
          <>
            <ol className="flex flex-col gap-1" aria-hidden="true">
              {rows.map((row, index) => (
                <li key={row.label} className="grid grid-cols-[2rem_1fr] items-center gap-2 text-xs">
                  <span className="text-right text-muted-foreground tabular-nums">{row.label}</span>
                  <span className="flex items-center gap-1.5">
                    <span
                      className={
                        index === highlighted ? 'h-4 rounded-r-[4px] bg-primary' : 'h-4 rounded-r-[4px] bg-primary/45'
                      }
                      // Une barre vide garde un trait : l'absence de victoire reste visible
                      style={{ width: row.count === 0 ? '2px' : `${(row.count / max) * 100}%` }}
                      title={`${row.count} victoire${row.count > 1 ? 's' : ''} en ${row.label} essai${row.label === '1' ? '' : 's'}`}
                    />
                    <span className="text-foreground tabular-nums">{row.count}</span>
                  </span>
                </li>
              ))}
            </ol>
            <table className="sr-only">
              <caption>Victoires selon le nombre d'essais</caption>
              <thead>
                <tr>
                  <th scope="col">Essais</th>
                  <th scope="col">Victoires</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.label}>
                    <td>{row.label}</td>
                    <td>{row.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </figure>
      <p className="text-xs text-muted-foreground">Les parties des jours passés (archives) ne comptent pas.</p>
    </div>
  )
}

export function PlayerStatsButton() {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm" className="glass">
          <BarChart3 aria-hidden="true" />
          Mes statistiques
        </Button>
      </SheetTrigger>
      <SheetContent className="glass w-full gap-0 overflow-y-auto border-l-white/10 sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="font-heading text-xl">Mes statistiques</SheetTitle>
          <SheetDescription>Ta série compte les jours gagnés d'affilée.</SheetDescription>
        </SheetHeader>
        <div className="px-4 pb-6">
          <PlayerStatsPanel />
        </div>
      </SheetContent>
    </Sheet>
  )
}
