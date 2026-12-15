import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { CalendarDays, Clapperboard, Flag } from 'lucide-react'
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
import { currentUserOptions } from '@/features/auth/authQueries'
import { pageItemVariants } from '@/lib/motion'
import { statusMeta } from './criteria'
import { dailyGameOptions } from './dailyQueries'
import { DayStats } from './DayStats'
import { GameOver } from './GameOver'
import { GuessInput } from './GuessInput'
import { GuessRow } from './GuessRow'
import { HowToPlay } from './HowToPlay'
import { ImportBanner } from './ImportBanner'
import { JokersPanel } from './JokersPanel'
import { MysterySheet } from './MysterySheet'
import { PlayerStatsButton, PlayerStatsPanel } from './PlayerStatsPanel'
import type { DailyGameInfo } from './types'
import { useDailyGame } from './useDailyGame'

const longDate = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })

/** `date` : AAAA-MM-JJ d'une archive (joueur connecté) ; absent pour le jeu du jour. */
export function DailyGamePage({ date }: { date?: string }) {
  const day = date ?? 'today'
  const { data: user, isPending: userPending } = useQuery(currentUserOptions())
  const { data: info, error, refetch } = useQuery(dailyGameOptions(day))

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8">
      {error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : !info || userPending ? (
        <GameSkeleton />
      ) : (
        // Un nouveau jour (minuit à Paris) ou un autre compte remonte la partie : nouvel état, nouvelle source.
        <DailyGame key={`${info.date}:${user?.id ?? 'anonyme'}`} info={info} loggedIn={Boolean(user)} day={day} />
      )}
    </div>
  )
}

function DailyGame({ info, loggedIn, day }: { info: DailyGameInfo; loggedIn: boolean; day: string }) {
  const { game, guessedIds, revealedId, guess, giveUp, takeJoker, jokerImage } = useDailyGame(info, loggedIn, day)
  const archive = day !== 'today'
  const finished = game.status !== 'IN_PROGRESS'
  const attempts = game.guesses.length

  return (
    <>
      <motion.header variants={pageItemVariants} className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="first-letter:uppercase">{longDate.format(new Date(info.date))}</span>
            {archive && <span className="rounded-full border border-white/15 px-2 py-0.5 text-xs">Archive</span>}
          </p>
          <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">
            Le film du jour <span className="text-primary">#{info.number}</span>
          </h1>
          <p className="text-muted-foreground">
            Trouve le film mystère : chaque essai le compare au film proposé, critère par critère.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {/* Ouverte d'elle-même pour un nouveau venu : partie du jour pas encore commencée */}
          <HowToPlay autoOpen={!archive && attempts === 0} />
          {loggedIn && (
            <>
              {archive ? (
                <Button asChild variant="outline" size="sm" className="glass">
                  <Link to="/jeu">
                    <Clapperboard aria-hidden="true" />
                    Jeu du jour
                  </Link>
                </Button>
              ) : null}
              <Button asChild variant="outline" size="sm" className="glass">
                <Link to="/jeu/archives">
                  <CalendarDays aria-hidden="true" />
                  Archives
                </Link>
              </Button>
              <PlayerStatsButton />
            </>
          )}
        </div>
      </motion.header>

      {archive && !finished && (
        <motion.p variants={pageItemVariants} className="text-sm text-muted-foreground">
          Partie d'un jour passé : elle ne compte ni dans ta série ni dans les statistiques.
        </motion.p>
      )}

      {loggedIn && !archive && <ImportBanner info={info} />}

      {finished ? (
        <>
          <GameOver game={game} number={info.number} archive={archive} />
          <DayStats date={info.date} wonIn={game.status === 'WON' ? attempts : null} />
          <motion.section variants={pageItemVariants} className="glass rounded-2xl p-5 sm:p-6" aria-labelledby="my-stats-heading">
            <h2 id="my-stats-heading" className="mb-4 font-heading text-lg font-semibold">
              {loggedIn ? 'Mes statistiques' : 'Garde ta série'}
            </h2>
            {loggedIn ? (
              <PlayerStatsPanel highlight={game.status === 'WON' && !archive ? attempts : undefined} />
            ) : (
              <p className="text-sm text-muted-foreground">
                <Link to="/login" search={{ redirect: '/jeu' }} className="font-medium text-foreground underline underline-offset-4">
                  Connecte-toi
                </Link>{' '}
                pour enregistrer tes parties, suivre ta série et rejouer les jours passés.
              </p>
            )}
          </motion.section>
        </>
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
          <MysterySheet guesses={game.guesses} />
        </motion.div>
      )}

      {!finished && attempts > 0 && (
        <motion.div variants={pageItemVariants}>
          <JokersPanel
            hints={game.hints}
            attempts={attempts}
            pending={takeJoker.isPending}
            onUse={(joker) => takeJoker.mutate(joker)}
            imageSrc={jokerImage}
          />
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
          Premiers jokers au bout de 3 essais. Essais illimités : moins tu en fais, plus ton score est haut.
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
            Le film du jour sera révélé et ton score sera de 0. Tu ne pourras plus rejouer ce film.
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
