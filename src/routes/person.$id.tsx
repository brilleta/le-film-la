import { createFileRoute, stripSearchParams } from '@tanstack/react-router'
import { MediaDetailError } from '@/features/media/MediaDetailPage'
import { loadPerson } from '@/features/people/loadPerson'
import { PersonPage } from '@/features/people/PersonPage'
import { personSearchDefaults, personSearchSchema } from '@/features/people/personSearch'
import { PersonSkeleton } from '@/features/people/PersonSkeleton'

export const Route = createFileRoute('/person/$id')({
  validateSearch: personSearchSchema,
  search: { middlewares: [stripSearchParams(personSearchDefaults)] },
  loader: ({ context, params }) => loadPerson(context.queryClient, params.id),
  pendingMs: 150,
  pendingComponent: PersonSkeleton,
  errorComponent: MediaDetailError,
  component: PersonRoute,
})

function PersonRoute() {
  const { id } = Route.useParams()
  return <PersonPage id={Number(id)} />
}
