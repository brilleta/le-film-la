import { createFileRoute } from '@tanstack/react-router'
import { AdminDailyPage } from '@/features/admin/daily/AdminDailyPage'
import { requireAdmin } from '@/features/admin/requireAdmin'

export const Route = createFileRoute('/_authenticated/admin_/jeu')({
  beforeLoad: ({ context }) => requireAdmin(context.user),
  component: AdminDailyPage,
})
