import { createFileRoute, stripSearchParams } from '@tanstack/react-router'
import { MyListPage } from '@/features/my-list/MyListPage'
import { myListSearchDefaults, myListSearchSchema } from '@/features/my-list/myListSearch'

export const Route = createFileRoute('/_authenticated/my-list')({
  validateSearch: myListSearchSchema,
  search: { middlewares: [stripSearchParams(myListSearchDefaults)] },
  component: MyListPage,
})
