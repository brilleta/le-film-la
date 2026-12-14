import { Lightbulb, Lock } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import type { Hints } from './types'

interface HintsPanelProps {
  hints: Hints
  attempts: number
  /** URL de l'affiche floutée d'un niveau débloqué (null si inconnue). */
  posterSrc: (level: 1 | 2) => string | null
}

const plural = (count: number, one: string, many: string) => `${count} ${count > 1 ? many : one}`

/** Indices débloqués aux paliers : slogan, puis affiche floutée par le back (très floue, puis moins). */
export function HintsPanel({ hints, attempts, posterSrc }: HintsPanelProps) {
  const level = hints.posterLevel === 0 ? null : hints.posterLevel
  const src = level === null ? null : posterSrc(level)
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
      {level !== null && src !== null && (
        <motion.div
          key={level}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative aspect-[2/3] w-20 shrink-0 overflow-hidden rounded-lg bg-muted sm:w-24"
        >
          {/* Image de quelques pixels servie par le back : agrandie et adoucie ici, l'affiche nette n'arrive jamais */}
          <img
            src={src}
            alt={level === 1 ? 'Affiche du film du jour, très floue' : 'Affiche du film du jour, floue'}
            className="size-full scale-110 object-cover blur-[3px]"
          />
        </motion.div>
      )}
    </section>
  )
}
