import { Link } from '@tanstack/react-router'
import { User } from 'lucide-react'
import { departmentLabel } from '@/features/people/personFacts'
import { profileUrl } from '@/lib/tmdb/images'
import type { PersonSummary } from '@/lib/tmdb/types'

export function PersonCard({ person }: { person: PersonSummary }) {
  const photo = profileUrl(person.profile_path)
  const department = departmentLabel(person)

  return (
    <Link
      to="/person/$id"
      params={{ id: String(person.id) }}
      className="glass group flex h-full items-center gap-3 rounded-xl p-3 transition-colors duration-200 hover:border-primary/50 focus-visible:border-primary/50"
    >
      <div className="size-14 shrink-0 overflow-hidden rounded-full bg-muted">
        {photo ? (
          <img src={photo} alt="" loading="lazy" decoding="async" className="size-full object-cover object-top" />
        ) : (
          <div className="flex size-full items-center justify-center text-muted-foreground">
            <User className="size-6" aria-hidden="true" />
          </div>
        )}
      </div>
      <div className="min-w-0">
        <h3 className="truncate text-sm font-medium group-hover:text-primary">{person.name}</h3>
        {department && <p className="text-xs text-muted-foreground">{department}</p>}
        {person.knownFor.length > 0 && (
          <p className="truncate text-xs text-muted-foreground">
            <span className="sr-only">Connu pour : </span>
            {person.knownFor.join(' · ')}
          </p>
        )}
      </div>
    </Link>
  )
}
