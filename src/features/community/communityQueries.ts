import { queryOptions } from '@tanstack/react-query'
import { apiFetch } from '@/lib/api'
import type { MediaType } from '@/lib/tmdb/types'

export interface CommunityReview {
  /** Identifiant de l'entrée (modération). */
  id: string
  author: string
  rating: number | null
  review: string
  updatedAt: string
  /** Écrite par l'utilisateur connecté. */
  mine: boolean
}

export interface Community {
  watchedCount: number
  ratingCount: number
  /** 0,5 à 5, arrondie au dixième ; null sans note. */
  averageRating: number | null
  reviewCount: number
  /** Absent pour un visiteur non connecté. */
  reviews?: CommunityReview[] | null
}

/** Dépend du compte (reviews visibles connecté) : supprimée au login/logout avec les autres queries du compte. */
export const communityKey = (type: MediaType, tmdbId: number) => ['community', type, tmdbId] as const

export const communityOptions = (type: MediaType, tmdbId: number) =>
  queryOptions({
    queryKey: communityKey(type, tmdbId),
    queryFn: ({ signal }) => apiFetch<Community>(`/api/movies/${type}/${tmdbId}/community`, { signal }),
  })
