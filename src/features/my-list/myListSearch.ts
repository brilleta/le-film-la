import { z } from 'zod'

export const MY_LIST_TABS = ['watchlist', 'watched'] as const

export const myListSearchDefaults = { tab: 'watchlist' } as const

export const myListSearchSchema = z.object({
  tab: z.enum(MY_LIST_TABS).default(myListSearchDefaults.tab).catch(myListSearchDefaults.tab),
})

export type MyListTab = z.output<typeof myListSearchSchema>['tab']
