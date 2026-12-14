import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ArrowRight, Clapperboard, Clock } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { currentUserOptions } from '@/features/auth/authQueries'
import { pageItemVariants } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { dailyGameOptions, dailyKey } from './dailyQueries'
import { loadGame } from './gameStorage'
import { nextParisMidnight } from './parisTime'
import type { GameStatus } from './types'
import { formatDuration, useCountdown } from './useCountdown'

/** Grille décorative (3 essais × 13 critères) : évoque le jeu sans rien dire du film du jour. */
const PREVIEW = ['WWPWCWWCWWWWW', 'PWWCCPWCWWPWW', 'CCCCCCCCCCCCC']
const TILE: Record<string, string> = { C: 'bg-emerald-700/90', P: 'bg-amber-400/90', W: 'bg-white/10' }

const plural = (count: number, one: string, many: string) => `${count} ${count > 1 ? many : one}`

interface Progress {
  status: GameStatus | null
  attempts: number
  score: number | null
}

/** Carte d'accueil du jeu : état de la partie du jour (navigateur ou compte) et bouton pour y aller. */
export function DailyGameTeaser() {
  const { data: info } = useQuery(dailyGameOptions('today'))
  const { data: user, isPending: userPending } = useQuery(currentUserOptions())
  if (!info || userPending) return null

  const local = user ? null : loadGame(info.date)
  const progress: Progress = user
    ? { status: info.game?.status ?? null, attempts: info.game?.attempts ?? 0, score: info.game?.score ?? null }
    : { status: local && local.guesses.length > 0 ? local.status : null, attempts: local?.guesses.length ?? 0, score: local?.score ?? null }
  const finished = progress.status === 'WON' || progress.status === 'GAVE_UP'

  const text = {
    WON: `Trouvé en ${plural(progress.attempts, 'essai', 'essais')} · ${progress.score ?? 0} points. Bravo !`,
    GAVE_UP: 'Partie abandonnée. Revanche demain ?',
    IN_PROGRESS: `Partie en cours : ${plural(progress.attempts, 'essai', 'essais')}. Le film t'attend.`,
  }[progress.status ?? 'IN_PROGRESS']
  const cta = finished ? 'Voir mon résultat' : progress.status ? 'Continuer' : 'Jouer'

  return (
    <motion.section
      variants={pageItemVariants}
      aria-labelledby="daily-teaser-heading"
      className="glass relative w-full max-w-3xl overflow-hidden rounded-3xl border-primary/30 p-5 shadow-[0_0_60px_-20px] shadow-primary/40 sm:p-6"
    >
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <div className="flex flex-1 flex-col gap-2">
          <p className="flex items-center gap-2 text-xs font-semibold tracking-widest text-primary uppercase">
            <Clapperboard className="size-4" aria-hidden="true" />
            Jeu quotidien · #{info.number}
          </p>
          <h2 id="daily-teaser-heading" className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">
            Le film du jour
          </h2>
          <p className="text-muted-foreground">
            {progress.status
              ? text
              : 'Un film mystère par jour. Propose des films : chaque essai le compare au mystère, critère par critère.'}
          </p>
          {finished && <NextFilm />}
        </div>

        <div className="flex flex-col items-stretch gap-4 sm:items-end">
          <ol className="hidden gap-1 sm:flex sm:flex-col" aria-hidden="true">
            {PREVIEW.map((row, index) => (
              <li key={index} className="flex gap-1">
                {[...row].map((cell, column) => (
                  <span key={column} className={cn('size-3 rounded-[3px]', TILE[cell])} />
                ))}
              </li>
            ))}
          </ol>
          <Button asChild size="lg" className="rounded-xl">
            <Link to="/jeu">
              {cta}
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>
    </motion.section>
  )
}

function NextFilm() {
  const queryClient = useQueryClient()
  const [target] = useState(() => nextParisMidnight())
  const remaining = useCountdown(target, () => void queryClient.invalidateQueries({ queryKey: dailyKey }))
  return (
    <p className="flex items-center gap-2 text-sm text-muted-foreground">
      <Clock className="size-4" aria-hidden="true" />
      Prochain film dans{' '}
      <time className="font-mono text-foreground tabular-nums" aria-live="off">
        {formatDuration(remaining)}
      </time>
    </p>
  )
}
