import { Film } from 'lucide-react'
import { motion } from 'motion/react'
import { gridItemVariants } from '@/lib/motion'
import { posterUrl } from '@/lib/tmdb/images'
import { CriterionTile } from './CriterionTile'
import type { GuessResult } from './types'

const TILE_STAGGER = 0.06

interface GuessRowProps {
  guess: GuessResult
  attempt: number
  reveal: boolean
}

/** Un essai : le film proposé, puis une tuile par critère (grille compacte sur mobile). */
export function GuessRow({ guess, attempt, reveal }: GuessRowProps) {
  const poster = posterUrl(guess.movie.posterPath, 'w185')
  return (
    <motion.li
      layout="position"
      variants={gridItemVariants}
      initial={reveal ? 'hidden' : false}
      animate="visible"
      className="glass rounded-2xl p-3 sm:p-4"
      aria-label={`Essai ${attempt} : ${guess.movie.title}${guess.found ? ', trouvé' : ''}`}
    >
      <div className="mb-3 flex items-center gap-3">
        {poster ? (
          <img src={poster} alt="" className="h-14 w-10 rounded-md object-cover" />
        ) : (
          <span className="flex h-14 w-10 items-center justify-center rounded-md bg-muted">
            <Film className="size-4 text-muted-foreground" aria-hidden="true" />
          </span>
        )}
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">Essai {attempt}</p>
          <p className="truncate font-heading text-lg font-semibold">
            {guess.movie.title}
            {guess.movie.year && <span className="font-normal text-muted-foreground"> ({guess.movie.year})</span>}
          </p>
        </div>
      </div>
      <ul className="grid grid-cols-3 gap-1.5 [perspective:800px] sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-7">
        {guess.criteria.map((criterion, index) => (
          <CriterionTile key={criterion.key} criterion={criterion} revealDelay={reveal ? index * TILE_STAGGER : null} />
        ))}
      </ul>
    </motion.li>
  )
}
