import { ScanSearch } from 'lucide-react'
import { motion } from 'motion/react'
import { useMemo } from 'react'
import { cn } from '@/lib/utils'
import { countryName, criterionLabels, flag, formatRating, formatRevenue, languageName, peopleCriteria } from './criteria'
import { deduce, type Deduction, type Range } from './deduce'
import { PersonPhoto } from './PersonPhoto'
import type { CriterionKey, GuessResult } from './types'

const levelClass: Record<Deduction['level'], string> = {
  known: 'border-emerald-400/40 bg-emerald-700/25',
  partial: 'border-amber-300/40 bg-amber-400/10',
  none: 'border-white/10 bg-white/5',
}

const levelLabel: Record<Deduction['level'], string> = {
  known: 'trouvé',
  partial: 'piste',
  none: 'à creuser',
}

const MAX_EXCLUDED = 6

/** Fiche du film mystère : tout ce que les essais ont révélé, déduit côté front (aucune donnée en plus du back). */
export function MysterySheet({ guesses }: { guesses: GuessResult[] }) {
  const deductions = useMemo(() => deduce(guesses), [guesses])
  const shown = deductions.filter((d) => d.level !== 'none' || d.excluded.length > 0)
  const unknown = deductions.filter((d) => d.level === 'none' && d.excluded.length === 0)

  return (
    <section aria-labelledby="mystery-heading" className="glass flex flex-col gap-3 rounded-2xl p-4">
      <h2 id="mystery-heading" className="flex flex-wrap items-baseline gap-x-2 font-heading text-base font-semibold">
        <span className="flex items-center gap-2">
          <ScanSearch className="size-4 self-center text-primary" aria-hidden="true" />
          Le film mystère
        </span>
        <span className="text-sm font-normal text-muted-foreground">ce que tes essais ont révélé</span>
      </h2>
      {shown.length > 0 ? (
        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {shown.map((deduction) => (
            <motion.div
              key={deduction.key}
              layout="position"
              className={cn('flex min-w-0 flex-col gap-1 rounded-xl border p-2.5', levelClass[deduction.level])}
            >
              <dt className="text-[0.7rem] font-semibold tracking-wide text-muted-foreground uppercase">
                {criterionLabels[deduction.key]}
                <span className="sr-only"> ({levelLabel[deduction.level]})</span>
              </dt>
              <DeductionValue deduction={deduction} />
            </motion.div>
          ))}
        </dl>
      ) : (
        <p className="text-sm text-muted-foreground">Rien de sûr pour l'instant : continue à proposer des films.</p>
      )}
      {unknown.length > 0 && shown.length > 0 && (
        <p className="text-xs text-muted-foreground">
          Encore inconnu : {unknown.map((d) => criterionLabels[d.key]).join(', ')}
        </p>
      )}
    </section>
  )
}

function DeductionValue({ deduction }: { deduction: Deduction }) {
  const { key, range, value, found, excluded } = deduction
  const people = peopleCriteria.has(key)
  return (
    <>
      {range && <dd className="font-heading text-base leading-tight font-semibold">{formatRange(key, range)}</dd>}
      {value !== null && <dd className="font-heading text-base leading-tight font-semibold">{label(key, value)}</dd>}
      {found.length > 0 && (
        <dd>
          <ul className={cn('flex flex-col text-sm leading-snug font-medium', people ? 'gap-1.5' : 'gap-0.5')}>
            {found.map((item) => (
              <li key={item.label} className={cn('break-words', people && 'flex min-w-0 items-center gap-2')}>
                {people && <PersonPhoto path={item.image} />}
                <span className="min-w-0">{label(key, item.label)}</span>
              </li>
            ))}
          </ul>
        </dd>
      )}
      {excluded.length > 0 && (
        <dd className="text-xs text-muted-foreground">
          <span>Pas : </span>
          <span className="line-through decoration-white/40">
            {excluded.slice(0, MAX_EXCLUDED).map((item) => label(key, item)).join(', ')}
          </span>
          {excluded.length > MAX_EXCLUDED && <span> +{excluded.length - MAX_EXCLUDED}</span>}
        </dd>
      )}
    </>
  )
}

function label(key: CriterionKey, text: string) {
  switch (key) {
    case 'COUNTRIES':
      return `${flag(text)} ${countryName(text)}`.trim()
    case 'LANGUAGE':
      return languageName(text)
    default:
      return text
  }
}

function formatBound(key: CriterionKey, value: number) {
  switch (key) {
    case 'RATING':
      return formatRating(value)
    case 'REVENUE':
      return formatRevenue(value)
    default:
      return String(value)
  }
}

/** « 1999 », « 1996 – 1999 », « ≥ 2027 », « ≤ 157 min »… */
function formatRange(key: CriterionKey, range: Range) {
  // Une note TMDB est entre 0 et 10 : une borne au-delà n'apprend rien
  const lo = key === 'RATING' && range.lo !== null && range.lo <= 0 ? null : range.lo
  const hi = key === 'RATING' && range.hi !== null && range.hi >= 100 ? null : range.hi
  const unit = key === 'RUNTIME' ? ' min' : ''
  const text = lo !== null && hi !== null
    ? lo === hi
      ? formatBound(key, lo)
      : `${formatBound(key, lo)} – ${formatBound(key, hi)}`
    : lo !== null
      ? `≥ ${formatBound(key, lo)}`
      : hi !== null
        ? `≤ ${formatBound(key, hi)}`
        : '?'
  return `${text}${unit}`
}
