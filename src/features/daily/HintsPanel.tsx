import { Lightbulb, Lock } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { hintPosterUrl } from './dailyQueries'
import type { StoredGame } from './gameStorage'

interface HintsPanelProps {
  date: string
  game: StoredGame
}

const plural = (count: number, one: string, many: string) => `${count} ${count > 1 ? many : one}`

/** Indices débloqués aux paliers : slogan, puis affiche floutée par le back (très floue, puis moins). */
export function HintsPanel({ date, game }: HintsPanelProps) {
  const { hints, posterAttempts } = game
  const attempts = game.guesses.length
  const level = hints.posterLevel === 0 ? null : hints.posterLevel
  const posterAt = level === null ? undefined : posterAttempts[level]
  const remaining = hints.nextHintAt === null ? null : hints.nextHintAt - attempts

  return (
    <section aria-labelledby="hints-heading" className="glass flex gap-4 rounded-2xl p-4">
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <h2 id="hints-heading" className="flex items-center gap-2 font-heading text-base font-semibold">
          <Lightbulb className="size-4 text-primary" aria-hidden="true" />
          Indices
        </h2>
        <AnimatePresence initial={false}>
          {hints.tagline && (
            <motion.blockquote
              key="tagline"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="border-l-2 border-primary/70 pl-3 text-sm italic"
            >
              « {hints.tagline} »
            </motion.blockquote>
          )}
        </AnimatePresence>
        {remaining !== null && remaining > 0 && (
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground" aria-live="polite">
            <Lock className="size-3.5" aria-hidden="true" />
            Prochain indice dans {plural(remaining, 'essai', 'essais')}
          </p>
        )}
      </div>
      {level !== null && posterAt !== undefined && (
        <motion.div
          key={level}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative aspect-[2/3] w-20 shrink-0 overflow-hidden rounded-lg bg-muted sm:w-24"
        >
          {/* Image de quelques pixels servie par le back : agrandie et adoucie ici, l'affiche nette n'arrive jamais */}
          <img
            src={hintPosterUrl(date, level, posterAt)}
            alt={level === 1 ? 'Affiche du film du jour, très floue' : 'Affiche du film du jour, floue'}
            className="size-full scale-110 object-cover blur-[3px]"
          />
        </motion.div>
      )}
    </section>
  )
}
