import { Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { deleteAccountErrorMessage, useDeleteAccount } from './authQueries'

/** Zone de suppression du compte (page « Mon compte ») : effacement définitif, confirmé par le mot de passe. */
export function DeleteAccountSection() {
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const deleteAccount = useDeleteAccount()

  const onOpenChange = (next: boolean) => {
    setOpen(next)
    if (!next) {
      setPassword('')
      deleteAccount.reset()
    }
  }

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    deleteAccount.mutate(password, { onSuccess: () => toast.success('Ton compte et ses données ont été supprimés.') })
  }

  return (
    <section className="glass grid gap-3 rounded-2xl border border-destructive/30 p-6 text-sm" aria-labelledby="delete-account-heading">
      <h2 id="delete-account-heading" className="font-heading text-lg font-semibold">
        Supprimer mon compte
      </h2>
      <p className="text-muted-foreground">
        Efface définitivement ton compte, ta liste, tes notes et avis, tes parties et ton historique d'accès à la
        recherche IA. Les statistiques anonymes du jeu restent.
      </p>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogTrigger asChild>
          <Button variant="destructive" className="justify-self-start">
            <Trash2 aria-hidden="true" />
            Supprimer mon compte
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={onSubmit} className="grid gap-4">
            <DialogHeader>
              <DialogTitle>Supprimer ton compte ?</DialogTitle>
              <DialogDescription>
                C'est définitif : rien ne pourra être récupéré. Saisis ton mot de passe pour confirmer.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-2">
              <Label htmlFor="delete-account-password">Mot de passe</Label>
              <Input
                id="delete-account-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                aria-invalid={deleteAccount.isError || undefined}
                aria-describedby={deleteAccount.isError ? 'delete-account-error' : undefined}
                required
              />
              {deleteAccount.isError && (
                <p id="delete-account-error" role="alert" className="text-sm text-destructive">
                  {deleteAccountErrorMessage(deleteAccount.error)}
                </p>
              )}
            </div>
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  Annuler
                </Button>
              </DialogClose>
              <Button type="submit" variant="destructive" disabled={!password || deleteAccount.isPending}>
                {deleteAccount.isPending ? 'Suppression…' : 'Supprimer définitivement'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  )
}
