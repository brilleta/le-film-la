import { MediaGrid } from '@/features/search/MediaGrid'
import type { MediaSummary } from '@/lib/tmdb/types'

/** Deux rangées de la grille sur grand écran. */
const MAX_SIMILAR = 10

export function SimilarTitles({ titles }: { titles: MediaSummary[] }) {
  return (
    <section aria-labelledby="similar-heading" className="space-y-3">
      <h2 id="similar-heading" className="font-heading text-xl font-semibold">
        Titres similaires
      </h2>
      <MediaGrid results={titles.slice(0, MAX_SIMILAR)} />
    </section>
  )
}
