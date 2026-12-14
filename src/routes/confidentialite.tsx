import { createFileRoute } from '@tanstack/react-router'
import { PrivacyPage } from '@/features/legal/PrivacyPage'

export const Route = createFileRoute('/confidentialite')({
  component: PrivacyPage,
})
