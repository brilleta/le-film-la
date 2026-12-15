import { Check, Lock, Sparkles } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { cn } from '@/lib/utils'
import { jokerMeta, possibleScore } from './jokers'
import type { Hints, Joker, JokerState } from './types'

const plural = (count: number, one: string, many: string) => `${count} ${count > 1 ? many : one}`

interface JokersPanelProps {
  hints: Hints
  attempts: number
  pending: boolean
  onUse: (joker: Joker) => void
  /** URL de l'image d'un joker image pris. */
  imageSrc: (joker: Joker, unlockAt: number) => string
}

/** Jokers au choix : débloqués par paliers d'essais, chacun retire des points au score si l'on trouve. */
export function JokersPanel({ hints, attempts, pending, onUse, imageSrc }: JokersPanelProps) {
  const [asked, setAsked] = useState<JokerState | null>(null)
  const remaining = hints.nextUnlockAt === null ? null : hints.nextUnlockAt - attempts

  return (
    <section aria-labelledby="jokers-heading" className="glass flex flex-col gap-4 rounded-2xl p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="jokers-heading" className="flex items-center gap-2 font-heading text-base font-semibold">
          <Sparkles className="size-4 self-center text-primary" aria-hidden="true" />
          Jokers
        </h2>
        <p className="text-sm text-muted-foreground" aria-live="polite">
          Si tu trouves au prochain essai :{' '}
          <strong className="font-heading text-base text-foreground">{possibleScore(attempts, hints.penalty)}</strong>{' '}
          points
          {hints.penalty > 0 && <span> (−{hints.penalty} de jokers)</span>}
        </p>
      </div>

      <RevealedHints hints={hints} imageSrc={imageSrc} />

      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {hints.jokers.map((state) => (
          <li key={state.joker}>
            <JokerButton state={state} attempts={attempts} pending={pending} onAsk={() => setAsked(state)} />
          </li>
        ))}
      </ul>
      {remaining !== null && remaining > 0 && (
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Lock className="size-3.5" aria-hidden="true" />
          {attempts === 0 ? 'Premiers jokers' : 'Nouveaux jokers'} dans {plural(remaining, 'essai', 'essais')}
        </p>
      )}

      <AlertDialog open={asked !== null} onOpenChange={(open) => !open && setAsked(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Joker « {asked && jokerMeta[asked.joker].label} » ?</AlertDialogTitle>
            <AlertDialogDescription>
              Il retire {asked?.cost} points à ton score si tu trouves le film. Ce choix est définitif.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Pas maintenant</AlertDialogCancel>
            <AlertDialogAction onClick={() => asked && onUse(asked.joker)}>Utiliser (−{asked?.cost})</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  )
}

function JokerButton({ state, attempts, pending, onAsk }: {
  state: JokerState
  attempts: number
  pending: boolean
  onAsk: () => void
}) {
  const { label, icon: Icon } = jokerMeta[state.joker]
  const usable = state.unlocked && state.available && !state.used
  const status = state.used
    ? 'Utilisé'
    : !state.available
      ? 'Indisponible pour ce film'
      : !state.unlocked
        ? attempts < state.unlockAt
          ? `Dès ${state.unlockAt} essais`
          : `Après « ${state.requires ? jokerMeta[state.requires].label : ''} »`
        : `−${state.cost} points`

  return (
    <button
      type="button"
      disabled={!usable || pending}
      onClick={onAsk}
      className={cn(
        'flex h-full w-full items-center gap-2.5 rounded-xl border p-2.5 text-left text-sm transition-colors',
        'focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
        state.used && 'border-emerald-400/40 bg-emerald-700/20',
        usable && 'border-primary/50 bg-primary/10 hover:bg-primary/20',
        !state.used && !usable && 'border-white/10 bg-white/5 text-muted-foreground',
        pending && usable && 'opacity-60',
      )}
    >
      <span
        className={cn(
          'flex size-8 shrink-0 items-center justify-center rounded-lg',
          usable ? 'bg-primary/20 text-primary' : 'bg-white/5',
        )}
      >
        {state.used ? <Check className="size-4" aria-hidden="true" /> : state.unlocked && state.available ? (
          <Icon className="size-4" aria-hidden="true" />
        ) : (
          <Lock className="size-4" aria-hidden="true" />
        )}
      </span>
      <span className="flex min-w-0 flex-col">
        <span className={cn('font-medium', usable || state.used ? 'text-foreground' : '')}>{label}</span>
        <span className="text-xs">{status}</span>
      </span>
    </button>
  )
}

function RevealedHints({ hints, imageSrc }: { hints: Hints; imageSrc: JokersPanelProps['imageSrc'] }) {
  const state = (joker: Joker) => hints.jokers.find((candidate) => candidate.joker === joker)
  const used = (joker: Joker) => state(joker)?.used ?? false
  const image = (joker: Joker) => imageSrc(joker, state(joker)?.unlockAt ?? 0)
  const face = used('FACE') ? 'FACE' : used('FACE_BLURRED') ? 'FACE_BLURRED' : null
  const poster = used('POSTER') ? 'POSTER' : used('POSTER_BLURRED') ? 'POSTER_BLURRED' : null
  const still = used('STILL')
  const hasText = hints.title || hints.tagline || hints.keywords?.length || hints.characters?.length
  if (!hasText && !face && !poster && !still) return null

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-white/10 bg-black/20 p-3 sm:flex-row sm:gap-4">
      <AnimatePresence initial={false}>
        {hasText && (
          <motion.div key="texts" layout className="flex min-w-0 flex-1 flex-col gap-3">
            {hints.title && <MaskedTitle title={hints.title} />}
            {hints.tagline && (
              <blockquote className="border-l-2 border-primary/70 pl-3 text-sm italic">« {hints.tagline} »</blockquote>
            )}
            {hints.keywords && hints.keywords.length > 0 && <Chips label="Mots-clés" items={hints.keywords} />}
            {hints.characters && hints.characters.length > 0 && (
              <Chips label="Personnages" items={hints.characters} />
            )}
          </motion.div>
        )}
      </AnimatePresence>
      {(face || poster || still) && (
        <div className="flex min-w-0 flex-wrap items-start gap-3 sm:shrink-0 sm:flex-nowrap">
          {face && (
            <figure className="flex flex-col items-center gap-1">
              <div className="size-20 overflow-hidden rounded-full bg-muted sm:size-24">
                {/* Visage flou : quelques pixels servis par le back, agrandis et adoucis ici */}
                <img
                  key={face}
                  src={image(face)}
                  alt={face === 'FACE' ? "Visage de l'acteur principal" : "Visage de l'acteur principal, flou"}
                  className={cn('size-full object-cover', face === 'FACE_BLURRED' && 'scale-110 blur-[3px]')}
                />
              </div>
              <figcaption className="text-xs text-muted-foreground">Tête d'affiche</figcaption>
            </figure>
          )}
          {poster && (
            <div className="aspect-[2/3] w-20 overflow-hidden rounded-lg bg-muted sm:w-24">
              <img
                key={poster}
                src={image(poster)}
                alt={poster === 'POSTER' ? 'Affiche du film du jour, floue' : 'Affiche du film du jour, très floue'}
                className="size-full scale-110 object-cover blur-[3px]"
              />
            </div>
          )}
          {still && (
            <img
              src={image('STILL')}
              alt="Détail d'une image du film du jour"
              className="h-28 w-auto max-w-full rounded-lg object-cover sm:h-32"
            />
          )}
        </div>
      )}
    </div>
  )
}

/** Une case par lettre, mots séparés ; la ponctuation reste visible. */
function MaskedTitle({ title }: { title: string }) {
  const words = title.split(' ').filter(Boolean)
  const lengths = words.map((word) => [...word].filter((char) => char === '_').length)
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Titre</span>
      <p className="sr-only">
        Titre en {plural(words.length, 'mot', 'mots')} : {lengths.map((n) => plural(n, 'lettre', 'lettres')).join(', ')}
      </p>
      <div className="flex flex-wrap gap-x-3 gap-y-1.5" aria-hidden="true">
        {words.map((word, w) => (
          <span key={w} className="flex gap-0.5">
            {[...word].map((char, c) =>
              char === '_' ? (
                <span key={c} className="h-6 w-4 rounded-sm border border-primary/50 bg-primary/10 sm:w-5" />
              ) : (
                <span key={c} className="flex h-6 items-end font-heading font-semibold">
                  {char}
                </span>
              ),
            )}
          </span>
        ))}
      </div>
    </div>
  )
}

function Chips({ label, items }: { label: string; items: string[] }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{label}</span>
      <ul className="flex flex-wrap gap-1.5">
        {items.map((item) => (
          <li key={item} className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-sm">
            {item}
          </li>
        ))}
      </ul>
    </div>
  )
}
