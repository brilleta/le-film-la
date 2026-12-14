import { createFileRoute, notFound } from '@tanstack/react-router'
import { DailyGamePage } from '@/features/daily/DailyGamePage'

/** Jeu d'un jour passé (connecté) ; le back refuse les dates futures (404) et avant le premier jour. */
export const Route = createFileRoute('/_authenticated/jeu/$date')({
  beforeLoad: ({ params }) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(params.date)) throw notFound()
  },
  component: ArchiveGame,
})

function ArchiveGame() {
  const { date } = Route.useParams()
  return <DailyGamePage date={date} />
}
