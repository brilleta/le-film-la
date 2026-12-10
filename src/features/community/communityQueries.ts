import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { ApiError, apiFetch, errorReference } from '@/lib/api'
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

/** Modération (admin) : retire le texte d'une review, la note et le statut de l'auteur restent. */
export function useRemoveReview(type: MediaType, tmdbId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (review: CommunityReview) =>
      apiFetch<void>(`/api/admin/reviews/${encodeURIComponent(review.id)}`, { method: 'DELETE' }),
    onSuccess: (_, review) => {
      toast.success(`Review de ${review.author} supprimée`)
      // Sa propre review : Ma liste doit l'oublier aussi.
      if (review.mine) void queryClient.invalidateQueries({ queryKey: ['my-list'] })
    },
    onError: (error) => {
      const reference = errorReference(error)
      const message =
        error instanceof ApiError
          ? error.status === 404
            ? 'Cette review n’existe plus.'
            : 'La review n’a pas pu être supprimée.'
          : 'Impossible de joindre le service. Vérifie ta connexion.'
      toast.error(message, reference ? { description: `Référence : ${reference}` } : undefined)
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: communityKey(type, tmdbId) }),
  })
}
