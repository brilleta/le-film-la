import { useQuery } from '@tanstack/react-query'
import { Link, useLocation } from '@tanstack/react-router'
import { Bookmark, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { currentUserOptions } from '@/features/auth/authQueries'
import type { MediaType } from '@/lib/tmdb/types'
import { findEntry, myListOptions, useMyListChange } from './myListQueries'
import { MyReviewEditor } from './MyReviewEditor'
import type { MyListStatus } from './types'

const STATUSES: { status: MyListStatus; label: string; Icon: typeof Bookmark }[] = [
  { status: 'WANT_TO_WATCH', label: 'À voir', Icon: Bookmark },
  { status: 'WATCHED', label: 'Vu', Icon: Check },
]

interface MyListButtonsProps {
  type: MediaType
  tmdbId: number
  title: string
}

/** « À voir » / « Vu » sur une fiche ; recliquer le statut actif retire le titre de la liste. */
export function MyListButtons(props: MyListButtonsProps) {
  const { data: user, isPending } = useQuery(currentUserOptions())
  if (isPending) return null
  return user ? <SignedInButtons {...props} /> : <SignedOutButtons />
}

function SignedOutButtons() {
  const { href } = useLocation()
  return (
    <div className="flex flex-wrap items-center gap-2">
      {STATUSES.map(({ status, label, Icon }) => (
        <Button key={status} asChild variant="outline" size="sm" className="glass">
          <Link to="/login" search={{ redirect: href }}>
            <Icon aria-hidden="true" />
            {label}
          </Link>
        </Button>
      ))}
      <span className="text-xs text-muted-foreground">Connecte-toi pour garder ta liste.</span>
    </div>
  )
}

function SignedInButtons({ type, tmdbId, title }: MyListButtonsProps) {
  const { data: entries, isPending } = useQuery(myListOptions())
  const change = useMyListChange()
  const entry = findEntry(entries, type, tmdbId)

  return (
    <div className="space-y-4">
    <div role="group" aria-label="Ma liste" className="flex flex-wrap gap-2">
      {STATUSES.map(({ status, label, Icon }) => {
        const active = entry?.status === status
        return (
          <Button
            key={status}
            variant={active ? 'default' : 'outline'}
            size="sm"
            className={active ? undefined : 'glass'}
            aria-pressed={active}
            disabled={isPending || change.isPending}
            onClick={() => change.mutate({ type, tmdbId, title, input: active ? null : { status }, previous: entry })}
          >
            <Icon aria-hidden="true" className={active && status === 'WANT_TO_WATCH' ? 'fill-current' : undefined} />
            {label}
          </Button>
        )
      })}
    </div>
    {/* key : un autre titre (navigation entre fiches) repart d'un éditeur neuf. */}
    {entry?.status === 'WATCHED' && <MyReviewEditor key={`${type}-${tmdbId}`} entry={entry} />}
    </div>
  )
}
