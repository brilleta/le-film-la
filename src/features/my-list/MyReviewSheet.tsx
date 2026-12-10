import { useQuery } from '@tanstack/react-query'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { findEntry, myListOptions } from './myListQueries'
import { MyReviewEditor } from './MyReviewEditor'
import type { MyListEntry } from './types'

/** Note et review depuis Ma liste ; l'entrée est relue dans le cache pour suivre chaque enregistrement. */
export function MyReviewSheet({ target, onClose }: { target: MyListEntry | null; onClose: () => void }) {
  const { data: entries } = useQuery(myListOptions())
  const entry = target ? findEntry(entries, target.type, target.tmdbId) : null

  return (
    <Sheet open={target !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="glass w-full gap-0 overflow-y-auto border-l-white/10 sm:max-w-md">
        {target && (
          <>
            <SheetHeader className="pb-2">
              <SheetTitle className="font-heading text-xl">{target.title}</SheetTitle>
              <SheetDescription>Note et review optionnelles, enregistrées au fur et à mesure.</SheetDescription>
            </SheetHeader>
            <div className="px-4 pb-6">
              {entry?.status === 'WATCHED' ? (
                <MyReviewEditor key={`${entry.type}-${entry.tmdbId}`} entry={entry} />
              ) : (
                <p className="text-sm text-muted-foreground">Ce titre n’est plus dans tes titres vus.</p>
              )}
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
