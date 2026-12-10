import { useSuspenseQuery } from '@tanstack/react-query'
import { useRouter, type ErrorComponentProps } from '@tanstack/react-router'
import { motion } from 'motion/react'
import { useEffect } from 'react'
import { BackButton } from '@/components/BackButton'
import { CommunityReviews } from '@/features/community/CommunityReviews'
import { ErrorState } from '@/components/ErrorState'
import { movieContentVariants, pageItemVariants } from '@/lib/motion'
import { mediaDetailsOptions } from '@/lib/api'
import type { MediaType } from '@/lib/tmdb/types'
import { CastList } from './CastList'
import { MediaBackdrop, MediaHero } from './MediaHero'
import { SimilarTitles } from './SimilarTitles'
import { TrailerEmbed } from './TrailerEmbed'
import { WatchProviders } from './WatchProviders'
import { pickTrailer } from './trailer'

export function MediaDetailPage({ mediaType, id }: { mediaType: MediaType; id: number }) {
  const { data: media } = useSuspenseQuery(mediaDetailsOptions(mediaType, id))
  const trailer = pickTrailer(media.videos.results)

  useEffect(() => {
    document.title = `${media.title} · Mais Si ! Le film là !`
    return () => {
      document.title = 'Mais Si ! Le film là !'
    }
  }, [media.title])

  return (
    <>
      <MediaBackdrop path={media.backdrop_path} />
      <motion.div variants={movieContentVariants} className="mx-auto w-full max-w-6xl space-y-8 px-4 py-8">
        <motion.div variants={pageItemVariants}>
          <BackButton />
        </motion.div>
        <MediaHero media={media} />
        <motion.div variants={pageItemVariants}>
          <WatchProviders offers={media.watch_providers} title={media.title} />
        </motion.div>
        {trailer && (
          <motion.div variants={pageItemVariants}>
            <TrailerEmbed video={trailer} title={media.title} />
          </motion.div>
        )}
        {media.credits.cast.length > 0 && (
          <motion.div variants={pageItemVariants}>
            <CastList cast={media.credits.cast} />
          </motion.div>
        )}
        <motion.div variants={pageItemVariants}>
          <CommunityReviews type={media.mediaType} tmdbId={media.id} />
        </motion.div>
        {media.similar.length > 0 && (
          <motion.div variants={pageItemVariants}>
            <SimilarTitles titles={media.similar} />
          </motion.div>
        )}
      </motion.div>
    </>
  )
}

export function MediaDetailError({ error }: ErrorComponentProps) {
  const router = useRouter()

  return (
    <div className="flex flex-1 items-center justify-center px-4 py-16">
      <ErrorState error={error} onRetry={() => void router.invalidate()} />
    </div>
  )
}
