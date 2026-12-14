import { createFileRoute } from '@tanstack/react-router'
import { DailyGamePage } from '@/features/daily/DailyGamePage'

export const Route = createFileRoute('/jeu')({
  component: DailyGamePage,
})
