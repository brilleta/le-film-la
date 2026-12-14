import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { ApiError, apiFetch, errorReference } from '@/lib/api'
import type { AdminDailyDay, AdminDailyOverview } from './types'

const adminDailyKey = ['admin', 'daily'] as const

export const adminDailyOptions = () =>
  queryOptions({
    queryKey: adminDailyKey,
    queryFn: ({ signal }) => apiFetch<AdminDailyOverview>('/api/admin/daily', { signal }),
    staleTime: 0,
  })

function showError(error: unknown) {
  const reference = errorReference(error)
  toast.error(error instanceof ApiError ? error.message : 'Vérifie ta connexion et réessaie.',
    reference ? { description: `Référence : ${reference}` } : undefined)
}

/** Impose un film (tmdbId) ou rend la date au tirage automatique (null). Seules les dates futures changent. */
export function useSetDailyMovie() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ date, tmdbId }: { date: string; tmdbId: number | null }) =>
      tmdbId === null
        ? apiFetch<AdminDailyDay>(`/api/admin/daily/${date}`, { method: 'DELETE' })
        : apiFetch<AdminDailyDay>(`/api/admin/daily/${date}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ tmdbId }),
          }),
    onSuccess: (day, { tmdbId }) => {
      queryClient.setQueryData<AdminDailyOverview>(adminDailyKey, (current) =>
        current
          ? { ...current, upcoming: current.upcoming.map((previous) => (previous.date === day.date ? day : previous)) }
          : current,
      )
      // Le film tiré n'est pas nommé : l'admin qui joue ne doit pas se le faire dévoiler
      toast.success(tmdbId === null ? 'Nouveau film tiré au hasard' : `${day.movie?.title} programmé`, {
        description: `Film du jour #${day.number}`,
      })
    },
    onError: showError,
  })
}
