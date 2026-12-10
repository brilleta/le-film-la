import { useQuery } from '@tanstack/react-query'
import { getRouteApi, Link } from '@tanstack/react-router'
import { Bookmark, Check } from 'lucide-react'
import { motion } from 'motion/react'
import { EmptyState } from '@/components/EmptyState'
import { ErrorState } from '@/components/ErrorState'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { MediaGrid, MediaGridSkeleton } from '@/features/search/MediaGrid'
import { pageItemVariants } from '@/lib/motion'
import type { MediaSummary } from '@/lib/tmdb/types'
import { myListOptions } from './myListQueries'
import type { MyListTab } from './myListSearch'
import type { MyListEntry } from './types'

const route = getRouteApi('/_authenticated/my-list')

const dateFormat = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })

const TABS: Record<MyListTab, { label: string; status: MyListEntry['status'] }> = {
  watchlist: { label: 'À voir', status: 'WANT_TO_WATCH' },
  watched: { label: 'Vus', status: 'WATCHED' },
}

function toSummary(entry: MyListEntry): MediaSummary {
  const watchedAt = entry.watchedAt ? `Vu le ${dateFormat.format(new Date(entry.watchedAt))}` : undefined
  return {
    mediaType: entry.type,
    id: entry.tmdbId,
    title: entry.title,
    date: entry.releaseDate ?? '',
    overview: '',
    poster_path: entry.posterPath,
    backdrop_path: null,
    // Pas la note TMDB ici : la carte n'affiche pas d'étoiles plutôt qu'une note qu'on n'a pas.
    vote_average: 0,
    subtitle: entry.status === 'WATCHED' ? watchedAt : `Ajouté le ${dateFormat.format(new Date(entry.addedAt))}`,
  }
}

export function MyListPage() {
  const { tab } = route.useSearch()
  const navigate = route.useNavigate()
  const { data: entries, error, refetch } = useQuery(myListOptions())
  const counts = {
    watchlist: entries?.filter((entry) => entry.status === 'WANT_TO_WATCH').length,
    watched: entries?.filter((entry) => entry.status === 'WATCHED').length,
  }
  const visible = entries?.filter((entry) => entry.status === TABS[tab].status).map(toSummary)

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8">
      <motion.header variants={pageItemVariants} className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <h1 className="font-heading text-3xl font-bold tracking-tight">Ma liste</h1>
        <Tabs value={tab} onValueChange={(value) => void navigate({ search: { tab: value as MyListTab }, replace: true })}>
          <TabsList className="glass rounded-xl" aria-label="Liste">
            {(Object.keys(TABS) as MyListTab[]).map((key) => (
              <TabsTrigger key={key} value={key} className="h-8 rounded-lg px-3">
                {TABS[key].label}
                {counts[key] !== undefined && <span className="text-muted-foreground">({counts[key]})</span>}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </motion.header>

      <motion.div variants={pageItemVariants}>
        {error ? (
          <ErrorState error={error} onRetry={() => void refetch()} />
        ) : !visible ? (
          <MediaGridSkeleton count={10} />
        ) : visible.length === 0 ? (
          <EmptyMyList tab={tab} />
        ) : (
          <MediaGrid results={visible} />
        )}
      </motion.div>
    </div>
  )
}

function EmptyMyList({ tab }: { tab: MyListTab }) {
  return (
    <EmptyState
      icon={tab === 'watchlist' ? <Bookmark /> : <Check />}
      title={tab === 'watchlist' ? 'Rien à voir pour l’instant' : 'Aucun titre vu pour l’instant'}
    >
      <p>
        Sur la fiche d’un film ou d’une série, utilise les boutons « À voir » et « Vu » pour remplir ta liste.
      </p>
      <Button asChild variant="outline" size="sm" className="glass mt-4">
        <Link to="/" search={{ q: '', mode: 'classic' }}>
          Chercher un titre
        </Link>
      </Button>
    </EmptyState>
  )
}
