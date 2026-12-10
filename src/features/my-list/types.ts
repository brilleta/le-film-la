import type { MediaType } from '@/lib/tmdb/types'

export type MyListStatus = 'WANT_TO_WATCH' | 'WATCHED'

/** Entrée de « Ma liste » telle que le back la renvoie (`/api/me/titles`). */
export interface MyListEntry {
  type: MediaType
  tmdbId: number
  title: string
  posterPath: string | null
  releaseDate: string | null
  status: MyListStatus
  /** 0,5 à 5 par demi-étoile. */
  rating: number | null
  review: string | null
  addedAt: string
  updatedAt: string
  watchedAt: string | null
}

export interface MyListInput {
  status: MyListStatus
  rating?: number | null
  review?: string | null
}
