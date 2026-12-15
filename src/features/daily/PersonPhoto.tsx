import { UserRound } from 'lucide-react'
import { profileUrl } from '@/lib/tmdb/images'

/** Photo d'une personne, pour la reconnaître ; silhouette si TMDB n'en a pas (ou partie jouée avant les photos). */
export function PersonPhoto({ path }: { path?: string }) {
  const src = profileUrl(path ?? null)
  return src ? (
    <img src={src} alt="" loading="lazy" className="size-6 shrink-0 rounded-full sm:size-8 object-cover ring-1 ring-current/30" />
  ) : (
    <span className="flex size-6 shrink-0 sm:size-8 items-center justify-center rounded-full bg-black/15 ring-1 ring-current/20">
      <UserRound className="size-3.5 opacity-70 sm:size-4" aria-hidden="true" />
    </span>
  )
}
