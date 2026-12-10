import type { QueryClient } from '@tanstack/react-query'
import { notFound } from '@tanstack/react-router'
import { ApiError, personOptions } from '@/lib/api'

export async function loadPerson(queryClient: QueryClient, id: string) {
  if (!/^[1-9]\d{0,9}$/.test(id)) throw notFound()
  try {
    await queryClient.ensureQueryData(personOptions(Number(id)))
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) throw notFound()
    throw error
  }
}
