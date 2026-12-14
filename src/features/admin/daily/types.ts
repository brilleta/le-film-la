import type { DailyGlobalStats, DailyMovie } from '@/features/daily/types'

export type DailyMovieSource = 'AUTO' | 'ADMIN'

export interface AdminDailyDay {
  date: string
  number: number
  /** null : pas encore tiré (il le sera quelques jours avant). */
  movie: DailyMovie | null
  source: DailyMovieSource | null
  /** null pour un jour à venir. */
  stats: DailyGlobalStats | null
}

export interface AdminDailyOverview {
  today: string
  firstGameDate: string
  /** 30 jours à partir de demain, dans l'ordre. */
  upcoming: AdminDailyDay[]
  /** Aujourd'hui et les jours précédents, du plus récent au plus ancien. */
  past: AdminDailyDay[]
}
