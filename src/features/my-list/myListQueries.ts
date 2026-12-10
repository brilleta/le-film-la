import { queryOptions, useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { ApiError, apiFetch, errorReference } from '@/lib/api'
import { communityKey } from '@/features/community/communityQueries'
import type { MediaType } from '@/lib/tmdb/types'
import type { MyListEntry, MyListInput } from './types'

export const myListKey = ['my-list'] as const

/**
 * La liste entière, une seule query : elle sert à la page Ma liste et à l'état des boutons de chaque fiche
 * (une liste perso reste petite, et une seule source évite les états contradictoires entre les deux).
 */
export const myListOptions = () =>
  queryOptions({
    queryKey: myListKey,
    queryFn: ({ signal }) => apiFetch<MyListEntry[]>('/api/me/titles', { signal }),
  })

export const findEntry = (entries: MyListEntry[] | undefined, type: MediaType, tmdbId: number) =>
  entries?.find((entry) => entry.type === type && entry.tmdbId === tmdbId) ?? null

const entryPath = (type: MediaType, tmdbId: number) => `/api/me/titles/${type}/${tmdbId}`

function putEntry(type: MediaType, tmdbId: number, input: MyListInput) {
  return apiFetch<MyListEntry>(entryPath(type, tmdbId), {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
}

function storeEntry(queryClient: QueryClient, entry: MyListEntry) {
  queryClient.setQueryData<MyListEntry[]>(myListKey, (entries = []) => [
    entry,
    ...entries.filter((other) => other.type !== entry.type || other.tmdbId !== entry.tmdbId),
  ])
}

function dropEntry(queryClient: QueryClient, type: MediaType, tmdbId: number) {
  queryClient.setQueryData<MyListEntry[]>(myListKey, (entries = []) =>
    entries.filter((entry) => entry.type !== type || entry.tmdbId !== tmdbId),
  )
}

export interface MyListChange {
  type: MediaType
  tmdbId: number
  title: string
  /** null : retirer le titre de la liste. */
  input: MyListInput | null
  /** État avant le changement, pour le bouton « Annuler » du toast. */
  previous: MyListEntry | null
  /** Pas de toast (note changée, annulation). */
  silent?: boolean
  /** Message du toast, à la place de celui déduit du statut. */
  message?: string
}

const successMessages = {
  WANT_TO_WATCH: (title: string) => `« ${title} » ajouté à ta liste « À voir »`,
  WATCHED: (title: string) => `« ${title} » marqué comme vu`,
  removed: (title: string) => `« ${title} » retiré de ta liste`,
}

/** Ajout, changement de statut ou retrait, avec annulation possible depuis le toast. */
export function useMyListChange() {
  const queryClient = useQueryClient()

  const mutation = useMutation({
    mutationFn: async ({ type, tmdbId, input }: MyListChange) => {
      if (input) return putEntry(type, tmdbId, input)
      await apiFetch<void>(entryPath(type, tmdbId), { method: 'DELETE' })
      return null
    },
    onSuccess: (entry, change) => {
      if (entry) storeEntry(queryClient, entry)
      else dropEntry(queryClient, change.type, change.tmdbId)
      // Note, review ou statut changés : les avis des membres sur ce titre aussi.
      void queryClient.invalidateQueries({ queryKey: communityKey(change.type, change.tmdbId) })
      if (change.silent) return
      const message =
        change.message ??
        (change.input ? successMessages[change.input.status](change.title) : successMessages.removed(change.title))
      toast.success(message, {
        action: {
          label: 'Annuler',
          onClick: () =>
            mutation.mutate({
              ...change,
              input: change.previous
                ? { status: change.previous.status, rating: change.previous.rating, review: change.previous.review }
                : null,
              previous: entry,
              silent: true,
              message: undefined,
            }),
        },
      })
    },
    onError: (error) => {
      const reference = errorReference(error)
      toast.error(changeErrorMessage(error), reference ? { description: `Référence : ${reference}` } : undefined)
      // L'état réel a pu changer ailleurs (autre onglet) : on le relit.
      void queryClient.invalidateQueries({ queryKey: myListKey })
    },
  })

  return mutation
}

function changeErrorMessage(error: unknown) {
  if (!(error instanceof ApiError)) return 'Impossible de joindre le service. Vérifie ta connexion.'
  if (error.code === 'CONCURRENT_MODIFICATION') return 'Ce titre vient d’être modifié ailleurs. Ta liste a été rechargée.'
  return error.message || 'La modification n’a pas pu être enregistrée.'
}
