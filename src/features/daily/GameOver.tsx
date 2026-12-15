import { useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Clock, Film, PartyPopper, Flag, Share2 } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { pageItemVariants } from '@/lib/motion'
import { posterUrl } from '@/lib/tmdb/images'
import { dailyKey } from './dailyQueries'
import { nextParisMidnight } from './parisTime'
import { shareText } from './shareText'
import { formatDuration, useCountdown } from './useCountdown'
import type { GameView } from './useDailyGame'

const plural = (count: number, one: string, many: string) => `${count} ${count > 1 ? many : one}`

interface GameOverProps {
  game: GameView
  number: number
  /** Partie d'un jour passé : pas de compte à rebours. */
  archive: boolean
}

/** Fin de partie : film révélé (lien vers sa fiche), score, partage et compte à rebours jusqu'au prochain film. */
export function GameOver({ game, number, archive }: GameOverProps) {
  const movie = game.movie
  if (!movie) return null
  const won = game.status === 'WON'
  const usedJokers = game.hints.jokers.filter((joker) => joker.used).length
  const poster = posterUrl(movie.posterPath, 'w342')

  return (
    <motion.section
      variants={pageItemVariants}
      initial="hidden"
      animate="visible"
      aria-labelledby="game-over-heading"
      className="glass flex flex-col gap-5 rounded-2xl p-5 sm:flex-row sm:p-6"
    >
      <Link to="/movie/$id" params={{ id: String(movie.tmdbId) }} className="mx-auto shrink-0 sm:mx-0">
        {poster ? (
          <img src={poster} alt={`Affiche de ${movie.title}`} className="aspect-[2/3] w-36 rounded-xl object-cover shadow-lg" />
        ) : (
          <span className="flex aspect-[2/3] w-36 items-center justify-center rounded-xl bg-muted">
            <Film className="size-8 text-muted-foreground" aria-hidden="true" />
          </span>
        )}
      </Link>
      <div className="flex flex-1 flex-col gap-3">
        <h2 id="game-over-heading" className="flex items-center gap-2 font-heading text-2xl font-bold" aria-live="polite">
          {won ? (
            <PartyPopper className="size-6 text-primary" aria-hidden="true" />
          ) : (
            <Flag className="size-6 text-muted-foreground" aria-hidden="true" />
          )}
          {won ? `Trouvé en ${plural(game.guesses.length, 'essai', 'essais')} !` : 'Partie abandonnée'}
        </h2>
        <p className="text-muted-foreground">
          Le film du jour était{' '}
          <Link
            to="/movie/$id"
            params={{ id: String(movie.tmdbId) }}
            className="font-semibold text-foreground underline-offset-4 hover:underline"
          >
            {movie.title}
          </Link>
          {movie.year && ` (${movie.year})`}.
        </p>
        <p className="font-heading text-4xl font-bold text-primary">
          {game.score ?? 0} <span className="text-lg font-semibold text-muted-foreground">points</span>
          {usedJokers > 0 && (
            <span className="ml-2 text-sm font-normal text-muted-foreground">
              🃏 {usedJokers} joker{usedJokers > 1 ? 's' : ''}
            </span>
          )}
        </p>
        {!archive && <Countdown />}
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => void share(shareText({ number, guesses: game.guesses, won, archive, jokers: usedJokers, url: shareUrl() }))}>
            <Share2 aria-hidden="true" />
            Partager
          </Button>
          <Button asChild variant="secondary" size="sm">
            <Link to="/movie/$id" params={{ id: String(movie.tmdbId) }}>
              Voir la fiche du film
            </Link>
          </Button>
        </div>
      </div>
    </motion.section>
  )
}

function Countdown() {
  const queryClient = useQueryClient()
  const [target] = useState(() => nextParisMidnight())
  // À minuit (heure de Paris), on redemande le jeu du jour : la page passe au film suivant.
  const remaining = useCountdown(target, () => void queryClient.invalidateQueries({ queryKey: dailyKey }))
  return (
    <p className="mt-auto flex items-center gap-2 text-sm text-muted-foreground">
      <Clock className="size-4" aria-hidden="true" />
      Prochain film dans{' '}
      <time className="font-mono text-foreground tabular-nums" aria-live="off">
        {formatDuration(remaining)}
      </time>
    </p>
  )
}

/** Lien vers le jeu du jour (pas vers l'archive : celui qui reçoit le message n'est pas forcément connecté). */
const shareUrl = () => `${window.location.origin}/jeu`

async function share(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    toast.success('Résultat copié', { description: 'Colle-le où tu veux : le film n’y figure pas.' })
  } catch {
    toast.error('Copie impossible', { description: 'Ton navigateur bloque l’accès au presse-papiers.' })
  }
}
