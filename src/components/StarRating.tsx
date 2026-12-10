import { Star } from 'lucide-react'
import { useState, type KeyboardEvent, type MouseEvent } from 'react'
import { spokenRating } from '@/lib/rating'
import { cn } from '@/lib/utils'

const STARS = [1, 2, 3, 4, 5]

/** Rangée d'étoiles remplie à `rating` sur 5 (demi-étoiles comprises), en deux calques : vides puis pleines rognées. */
function Stars({ rating, className }: { rating: number; className?: string }) {
  return (
    <span className={cn('relative inline-flex', className)} aria-hidden="true">
      {STARS.map((star) => (
        <Star key={star} className="size-[1em] text-muted-foreground/50" />
      ))}
      <span className="absolute inset-0 flex overflow-hidden" style={{ width: `${(rating / 5) * 100}%` }}>
        {STARS.map((star) => (
          <Star key={star} className="size-[1em] shrink-0 fill-primary text-primary" />
        ))}
      </span>
    </span>
  )
}

/** Affichage seul, avec le texte pour les lecteurs d'écran. */
export function StarRatingDisplay({ rating, className }: { rating: number; className?: string }) {
  return (
    <span className={cn('inline-flex items-center', className)}>
      <Stars rating={rating} />
      <span className="sr-only">{spokenRating(rating)}</span>
    </span>
  )
}

interface StarRatingInputProps {
  value: number | null
  onChange: (value: number | null) => void
  label: string
  disabled?: boolean
}

/**
 * Note de 0,5 à 5 par demi-étoile. Souris : moitié gauche d'une étoile = demi-étoile ; recliquer la note
 * actuelle l'efface. Clavier (rôle slider) : flèches ±0,5, Début/Fin, Suppr ou Retour arrière pour effacer.
 */
export function StarRatingInput({ value, onChange, label, disabled }: StarRatingInputProps) {
  const [hovered, setHovered] = useState<number | null>(null)

  const pointerValue = (event: MouseEvent<HTMLSpanElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    const raw = ((event.clientX - box.left) / box.width) * 5
    return Math.min(5, Math.max(0.5, Math.ceil(raw * 2) / 2))
  }

  const onKeyDown = (event: KeyboardEvent<HTMLSpanElement>) => {
    const current = value ?? 0
    const next = (() => {
      switch (event.key) {
        case 'ArrowRight':
        case 'ArrowUp':
          return Math.min(5, current + 0.5)
        case 'ArrowLeft':
        case 'ArrowDown':
          return current <= 0.5 ? null : current - 0.5
        case 'Home':
          return 0.5
        case 'End':
          return 5
        case 'Delete':
        case 'Backspace':
          return null
        default:
          return undefined
      }
    })()
    if (next === undefined) return
    event.preventDefault()
    if (next !== value) onChange(next)
  }

  const shown = hovered ?? value ?? 0

  return (
    <span
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label={label}
      aria-valuemin={0.5}
      aria-valuemax={5}
      aria-valuenow={value ?? undefined}
      aria-valuetext={value === null ? 'Pas de note' : spokenRating(value)}
      aria-disabled={disabled}
      onKeyDown={disabled ? undefined : onKeyDown}
      onMouseMove={disabled ? undefined : (event) => setHovered(pointerValue(event))}
      onMouseLeave={() => setHovered(null)}
      onClick={
        disabled
          ? undefined
          : (event) => {
              const clicked = pointerValue(event)
              onChange(clicked === value ? null : clicked)
            }
      }
      className={cn(
        'inline-flex cursor-pointer rounded-md text-2xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
        disabled && 'cursor-not-allowed opacity-50',
      )}
    >
      <Stars rating={shown} />
    </span>
  )
}
