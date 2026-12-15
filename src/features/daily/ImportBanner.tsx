import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link2 } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { ApiError, errorReference } from '@/lib/api'
import { pageItemVariants } from '@/lib/motion'
import { dailyTodayKey, myStatsKey, postImport } from './dailyQueries'
import { loadGame, removeGame } from './gameStorage'
import type { DailyGameInfo } from './types'

const plural = (count: number, one: string, many: string) => `${count} ${count > 1 ? many : one}`

/**
 * Joueur qui vient de se connecter avec une partie anonyme du jour sur cet appareil, et sans partie du jour sur son
 * compte : on lui propose de la rattacher. Le back recalcule tout à partir des films proposés.
 */
export function ImportBanner({ info }: { info: DailyGameInfo }) {
  const queryClient = useQueryClient()
  const [local, setLocal] = useState(() => (info.game ? null : loadGame(info.date)))

  const attach = useMutation({
    mutationFn: () => {
      const guesses = [...(local?.guesses ?? [])].reverse().map((guess) => guess.movie.tmdbId)
      return postImport(info.date, guesses, local?.status === 'GAVE_UP', local?.jokers ?? [])
    },
    onSuccess: (game) => {
      queryClient.setQueryData<DailyGameInfo>(dailyTodayKey, (current) => (current ? { ...current, game } : current))
      void queryClient.invalidateQueries({ queryKey: dailyTodayKey })
      void queryClient.invalidateQueries({ queryKey: myStatsKey })
      removeGame(info.date)
      setLocal(null)
      toast.success('Partie rattachée à ton compte')
    },
    onError: (error) => {
      if (error instanceof ApiError && error.code === 'GAME_EXISTS') {
        // Partie du jour déjà commencée sur un autre appareil : c'est elle qui compte.
        removeGame(info.date)
        setLocal(null)
        void queryClient.invalidateQueries({ queryKey: dailyTodayKey })
      }
      const reference = errorReference(error)
      toast.error(error instanceof ApiError ? error.message : 'Vérifie ta connexion et réessaie.',
        reference ? { description: `Référence : ${reference}` } : undefined)
    },
  })

  if (!local || local.guesses.length === 0 || info.game) return null

  const dismiss = () => {
    removeGame(info.date)
    setLocal(null)
  }

  return (
    <motion.section
      variants={pageItemVariants}
      initial="hidden"
      animate="visible"
      aria-labelledby="import-heading"
      className="glass flex flex-col gap-3 rounded-2xl border-primary/40 p-4 sm:flex-row sm:items-center"
    >
      <Link2 className="hidden size-5 shrink-0 text-primary sm:block" aria-hidden="true" />
      <div className="flex-1">
        <h2 id="import-heading" className="font-heading font-semibold">
          Rattacher ta partie à ton compte ?
        </h2>
        <p className="text-sm text-muted-foreground">
          Tu as commencé la partie du jour sans être connecté ({plural(local.guesses.length, 'essai', 'essais')}
          {local.status === 'WON' ? ', trouvé' : local.status === 'GAVE_UP' ? ', abandonnée' : ''}). Rattachée, elle
          compte dans ta série et te suit sur tous tes appareils.
        </p>
      </div>
      <div className="flex gap-2">
        <Button variant="ghost" size="sm" onClick={dismiss} disabled={attach.isPending}>
          Recommencer
        </Button>
        <Button size="sm" onClick={() => attach.mutate()} disabled={attach.isPending}>
          Rattacher
        </Button>
      </div>
    </motion.section>
  )
}
