import { Link, useCanGoBack, useRouter } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'

/** Retour arrière si l'historique le permet (arrivée depuis l'appli), sinon lien vers l'accueil. */
export function BackButton() {
  const router = useRouter()
  const canGoBack = useCanGoBack()

  if (canGoBack) {
    return (
      <Button variant="ghost" size="sm" onClick={() => router.history.back()}>
        <ArrowLeft aria-hidden="true" />
        Retour
      </Button>
    )
  }

  return (
    <Button asChild variant="ghost" size="sm">
      <Link to="/" search={{ q: '', mode: 'classic' }}>
        <ArrowLeft aria-hidden="true" />
        Accueil
      </Link>
    </Button>
  )
}
