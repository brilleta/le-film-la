import { ArrowDown, ArrowUp, Check, CircleHelp, Minus, UserRound, X } from 'lucide-react'
import { motion } from 'motion/react'
import { profileUrl } from '@/lib/tmdb/images'
import { cn } from '@/lib/utils'
import {
  countryName,
  criterionLabels,
  directionLabel,
  emptyText,
  flag,
  formatValue,
  peopleCriteria,
  statusMeta,
} from './criteria'
import type { Criterion, CriterionStatus } from './types'

const statusIcons: Record<CriterionStatus, typeof Check> = {
  CORRECT: Check,
  PARTIAL: Minus,
  WRONG: X,
  UNKNOWN: CircleHelp,
}

interface CriterionTileProps {
  criterion: Criterion
  /** Animation de révélation (le dernier essai seulement), décalée selon la position. */
  revealDelay: number | null
}

export function CriterionTile({ criterion, revealDelay }: CriterionTileProps) {
  const meta = statusMeta[criterion.status]
  const Icon = statusIcons[criterion.status]
  const value = formatValue(criterion)
  const Arrow = criterion.direction === 'HIGHER' ? ArrowUp : ArrowDown
  const people = peopleCriteria.has(criterion.key)
  const items = criterion.key === 'COUNTRIES'
    ? criterion.items.map((item) => ({ ...item, label: `${flag(item.label)} ${countryName(item.label)}`.trim() }))
    : criterion.items

  return (
    <motion.li
      initial={revealDelay === null ? false : { rotateX: 90, opacity: 0 }}
      animate={{ rotateX: 0, opacity: 1 }}
      transition={{ delay: revealDelay ?? 0, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className={cn('flex min-h-20 min-w-0 flex-col gap-1 rounded-xl border p-1.5 text-sm [transform-style:preserve-3d] sm:min-h-24 sm:p-2', meta.className)}
    >
      <span className="flex items-center justify-between gap-1 text-[0.65rem] font-semibold tracking-wide uppercase opacity-85 sm:text-[0.7rem]">
        {criterionLabels[criterion.key]}
        <Icon className="size-3.5 shrink-0" aria-hidden="true" />
      </span>
      <span className="sr-only">{meta.label} :</span>
      {value !== null && (
        <span className="flex items-center gap-1 font-heading text-sm leading-tight font-semibold sm:text-base">
          <span className="break-words">{value}</span>
          {criterion.direction && (
            <>
              <Arrow className="size-4 shrink-0" aria-hidden="true" />
              <span className="sr-only">, {directionLabel(criterion.key, criterion.direction)}</span>
            </>
          )}
        </span>
      )}
      {items.length > 0 ? (
        <ul className={cn('flex flex-col text-xs leading-snug', people ? 'gap-1' : 'gap-0.5')}>
          {items.map((item) => (
            <li
              key={item.label}
              className={cn(
                'break-words',
                item.common ? 'font-semibold' : 'opacity-70',
                people && 'flex min-w-0 items-center gap-1.5',
              )}
            >
              {people && <PersonPhoto path={item.image} />}
              <span className="min-w-0">
                {item.label}
                {item.common && criterion.status !== 'CORRECT' && <span className="sr-only"> (en commun)</span>}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        value === null && <span className="text-xs opacity-80">{emptyText(criterion)}</span>
      )}
      {value !== null && criterion.status === 'UNKNOWN' && (
        <span className="text-xs opacity-80">Inconnu pour le film du jour</span>
      )}
    </motion.li>
  )
}

/** Photo d'une personne, pour la reconnaître ; silhouette si TMDB n'en a pas (ou partie jouée avant les photos). */
function PersonPhoto({ path }: { path?: string }) {
  const src = profileUrl(path ?? null)
  return src ? (
    <img src={src} alt="" loading="lazy" className="size-8 shrink-0 rounded-full object-cover ring-1 ring-current/30" />
  ) : (
    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-black/15 ring-1 ring-current/20">
      <UserRound className="size-4 opacity-70" aria-hidden="true" />
    </span>
  )
}
