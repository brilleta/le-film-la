import { createFileRoute } from '@tanstack/react-router'
import { ArchivesPage } from '@/features/daily/ArchivesPage'

export const Route = createFileRoute('/_authenticated/jeu/archives')({
  component: ArchivesPage,
})
