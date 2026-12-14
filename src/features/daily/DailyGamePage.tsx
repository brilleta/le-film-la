import { useQuery } from '@tanstack/react-query'
import { Flag } from 'lucide-react'
import { motion } from 'motion/react'
import { ErrorState } from '@/components/ErrorState'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { pageItemVariants } from '@/lib/motion'
import { statusMeta } from './criteria'
import { dailyTodayOptions } from './dailyQueries'
import { GameOver } from './GameOver'
import { GuessInput } from './GuessInput'
import { GuessRow } from './GuessRow'
import { HintsPanel } from './HintsPanel'
import type { DailyGameInfo } from './types'
import { useDailyGame } from './useDailyGame'

const longDate = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })

export function DailyGamePage() {
  const { data: info, error, refetch } = useQuery(dailyTodayOptions())

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8">
      {error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : !info ? (
        <GameSkeleton />
      ) : (
        // Un nouveau jour (minuit à Paris) remonte la partie : nouvel état, nouvelle clé de stockage.
        <DailyGame key={info.date} info={info} />
      )}
    </div>
  )
}

function DailyGame({ info }: { info: DailyGameInfo }) {
  const { game, guessedIds, revealedId, guess, giveUp } = useDailyGame(info)
  const finished = game.status !== 'IN_PROGRESS'
  const attempts = game.guesses.length

  return (
    <>
      <motion.header variants={pageItemVariants} className="flex flex-col gap-1">
        <p className="text-sm text-muted-foreground first-letter:uppercase">{longDate.format(new Date(info.date))}</p>
        <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">
          Le film du jour <span className="text-primary">#{info.number}</span>
        </h1>
        <p className="text-muted-foreground">
          Trouve le film mystère : chaque essai le compare au film proposé, critère par critère.
        </p>
      </motion.header>

      {finished ? (
        <GameOver game={game} />
      ) : (
        <motion.div variants={pageItemVariants} className="flex flex-col gap-3">
          <GuessInput guessedIds={guessedIds} pending={guess.isPending} onGuess={(movie) => guess.mutate(movie)} />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Legend />
            {attempts > 0 && <GiveUpButton pending={giveUp.isPending} onConfirm={() => giveUp.mutate()} />}
          </div>
        </motion.div>
      )}

      {!finished && attempts > 0 && (
        <motion.div variants={pageItemVariants}>
          <HintsPanel date={info.date} game={game} />
        </motion.div>
      )}

      {attempts > 0 ? (
        <motion.ol variants={pageItemVariants} className="flex flex-col gap-3" aria-label="Essais, du plus récent au plus ancien">
          {game.guesses.map((previous, index) => (
            <GuessRow
              key={previous.movie.tmdbId}
              guess={previous}
              attempt={attempts - index}
              reveal={previous.movie.tmdbId === revealedId}
            />
          ))}
        </motion.ol>
      ) : (
        <motion.p variants={pageItemVariants} className="text-center text-sm text-muted-foreground">
          Premier indice au bout de 5 essais. Essais illimités : moins tu en fais, plus ton score est haut.
        </motion.p>
      )}
    </>
  )
}

function Legend() {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground" aria-label="Légende des couleurs">
      {(['CORRECT', 'PARTIAL', 'WRONG', 'UNKNOWN'] as const).map((status) => (
        <li key={status} className="flex items-center gap-1.5">
          <span className={`size-3 rounded-sm border ${statusMeta[status].className}`} aria-hidden="true" />
          {statusMeta[status].label}
        </li>
      ))}
      <li>↑ ↓ : le film du jour est plus récent, plus long…</li>
    </ul>
  )
}

function GiveUpButton({ pending, onConfirm }: { pending: boolean; onConfirm: () => void }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="sm" className="text-muted-foreground" disabled={pending}>
          <Flag aria-hidden="true" />
          Abandonner
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Abandonner la partie ?</AlertDialogTitle>
          <AlertDialogDescription>
            Le film du jour sera révélé et ton score sera de 0. Tu ne pourras plus jouer aujourd'hui.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Continuer à chercher</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>Voir la réponse</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

function GameSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-hidden="true">
      <Skeleton className="h-10 w-72" />
      <Skeleton className="h-15 w-full rounded-2xl" />
      <Skeleton className="h-40 w-full rounded-2xl" />
    </div>
  )
}
