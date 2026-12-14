import { createFileRoute } from '@tanstack/react-router'
import { LegalNoticePage } from '@/features/legal/LegalNoticePage'

export const Route = createFileRoute('/mentions-legales')({
  component: LegalNoticePage,
})
