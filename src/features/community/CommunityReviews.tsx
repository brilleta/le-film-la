import { useQuery } from '@tanstack/react-query'
import { Link, useLocation } from '@tanstack/react-router'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { StarRatingDisplay } from '@/components/StarRating'
import { formatRating } from '@/lib/rating'
import type { MediaType } from '@/lib/tmdb/types'
import { communityOptions, type Community, type CommunityReview } from './communityQueries'

const dateFormat = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
const plural = (count: number, one: string, many: string) => `${count} ${count > 1 ? many : one}`

export function CommunityReviews({ type, tmdbId }: { type: MediaType; tmdbId: number }) {
  const { data, isPending, isError } = useQuery(communityOptions(type, tmdbId))

  return (
    <section aria-labelledby="community-heading" className="glass space-y-4 rounded-2xl p-5 sm:p-6">
      <h2 id="community-heading" className="font-heading text-xl font-semibold">
        Avis des membres
      </h2>
      {isPending ? (
        <Skeleton className="h-6 w-48" />
      ) : isError ? (
        // Section secondaire : une erreur ne doit pas encombrer la fiche.
        <p className="text-sm text-muted-foreground">Les avis ne sont pas disponibles pour le moment.</p>
      ) : (
        <>
          <Summary community={data} />
          <Reviews community={data} />
        </>
      )}
    </section>
  )
}

function Summary({ community }: { community: Community }) {
  const { averageRating, ratingCount, watchedCount } = community
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
      {averageRating === null ? (
        <span className="text-muted-foreground">Pas encore de note.</span>
      ) : (
        <span className="flex items-center gap-2">
          <StarRatingDisplay rating={averageRating} className="text-lg" />
          <span className="font-semibold" aria-hidden="true">
            {formatRating(averageRating)}
          </span>
          <span className="text-muted-foreground">({plural(ratingCount, 'note', 'notes')})</span>
        </span>
      )}
      {watchedCount > 0 && (
        <span className="text-muted-foreground">
          {watchedCount > 1 ? `${watchedCount} membres l’ont vu` : '1 membre l’a vu'}
        </span>
      )}
    </div>
  )
}

function Reviews({ community }: { community: Community }) {
  const { href } = useLocation()

  if (!community.reviews) {
    if (community.reviewCount === 0) return null
    return (
      <p className="text-sm text-muted-foreground">
        {plural(community.reviewCount, 'review écrite', 'reviews écrites')}.{' '}
        <Link to="/login" search={{ redirect: href }} className="font-medium text-foreground underline underline-offset-4 hover:text-primary">
          Connecte-toi
        </Link>{' '}
        pour les lire.
      </p>
    )
  }

  if (community.reviews.length === 0) {
    return <p className="text-sm text-muted-foreground">Aucune review pour l’instant.</p>
  }

  return (
    <ul className="divide-y divide-white/10">
      {community.reviews.map((review) => (
        <ReviewItem key={review.id} review={review} />
      ))}
    </ul>
  )
}

function ReviewItem({ review }: { review: CommunityReview }) {
  return (
    <li className="space-y-1.5 py-3 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <span className="font-medium">{review.author}</span>
        {review.mine && <Badge variant="secondary">Toi</Badge>}
        {review.rating !== null && <StarRatingDisplay rating={review.rating} />}
        <time dateTime={review.updatedAt} className="text-xs text-muted-foreground">
          {dateFormat.format(new Date(review.updatedAt))}
        </time>
      </div>
      <p className="text-sm leading-relaxed whitespace-pre-line">{review.review}</p>
    </li>
  )
}
