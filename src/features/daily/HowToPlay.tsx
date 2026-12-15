import { CircleHelp } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { CriterionTile } from './CriterionTile'
import type { Criterion } from './types'

/** Aide déjà vue sur ce navigateur : elle ne s'ouvre plus d'elle-même. */
const SEEN_KEY = 'le-film-la:daily:how-to-play-seen'

function alreadySeen() {
  try {
    return localStorage.getItem(SEEN_KEY) !== null
  } catch {
    return true
  }
}

function markSeen() {
  try {
    localStorage.setItem(SEEN_KEY, '1')
  } catch {
    // Stockage indisponible (navigation privée stricte) : l'aide reste accessible par le bouton.
  }
}

/** Un essai fictif (Matrix) face à un film du jour imaginaire : les quatre cas à connaître. */
const example: Criterion[] = [
  { key: 'YEAR', status: 'PARTIAL', direction: 'HIGHER', value: '1999', items: [] },
  {
    key: 'GENRES',
    status: 'PARTIAL',
    direction: null,
    value: null,
    items: [{ label: 'Action', common: false }, { label: 'Science-Fiction', common: true }],
  },
  { key: 'RUNTIME', status: 'CORRECT', direction: 'LOWER', value: '136', items: [] },
  { key: 'COLLECTION', status: 'WRONG', direction: null, value: 'Matrix', items: [] },
]

/**
 * Règles du film du jour. S'ouvre seule à la première visite d'un joueur qui n'a pas encore joué (`autoOpen`),
 * puis reste disponible par le bouton « Comment jouer ».
 * Seuils et paliers recopiés de la configuration du back (`daily.compare.*`, enum `Joker`, `ScoreCalculator`).
 */
export function HowToPlay({ autoOpen }: { autoOpen: boolean }) {
  const [open, setOpen] = useState(() => autoOpen && !alreadySeen())

  const onOpenChange = (next: boolean) => {
    setOpen(next)
    if (!next) markSeen()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="glass">
          <CircleHelp aria-hidden="true" />
          Comment jouer
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl">Comment jouer</DialogTitle>
          <DialogDescription>
            Un film mystère par jour, le même pour tout le monde. Propose des films : chacun est comparé au film du
            jour sur 13 critères.
          </DialogDescription>
        </DialogHeader>

        <section className="flex flex-col gap-3 text-sm" aria-labelledby="how-example">
          <h3 id="how-example" className="font-heading text-base font-semibold">
            Exemple : tu proposes Matrix (1999)
          </h3>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Quatre critères de l'exemple">
            {example.map((criterion) => (
              <CriterionTile key={criterion.key} criterion={criterion} revealDelay={null} />
            ))}
          </ul>
          <ul className="flex flex-col gap-1.5 text-muted-foreground">
            <li>
              <strong className="text-foreground">Année orange ↑</strong> : le film du jour est sorti après 1999, à
              3 ans près.
            </li>
            <li>
              <strong className="text-foreground">Genres orange</strong> : au moins un genre en commun (en gras), mais
              pas tous.
            </li>
            <li>
              <strong className="text-foreground">Durée verte</strong> : à 5 minutes près. La flèche dit quand même
              dans quel sens chercher.
            </li>
            <li>
              <strong className="text-foreground">Saga grise</strong> : le film du jour ne fait pas partie de Matrix.
            </li>
          </ul>
        </section>

        <section className="flex flex-col gap-2 text-sm" aria-labelledby="how-colors">
          <h3 id="how-colors" className="font-heading text-base font-semibold">
            Les critères
          </h3>
          <ul className="flex flex-col gap-1.5 text-muted-foreground">
            <li>
              <strong className="text-foreground">Année, durée, note TMDB, box-office</strong> : vert si c'est
              (presque) pareil, orange si c'est proche, avec une flèche ↑ ↓ vers la bonne valeur. Proche = 3 ans,
              15 minutes, 1 point de note, ou la moitié des recettes.
            </li>
            <li>
              <strong className="text-foreground">Genres et pays</strong> : vert si tout est identique, orange si au
              moins un est en commun.
            </li>
            <li>
              <strong className="text-foreground">Réalisation et musique</strong> : vert dès qu'une personne est en
              commun.
            </li>
            <li>
              <strong className="text-foreground">Acteurs, scénario, studios</strong> : orange dès qu'un nom est en
              commun (les 10 premiers acteurs du casting).
            </li>
            <li>
              <strong className="text-foreground">Langue et saga</strong> : vert ou gris.
            </li>
            <li>
              <strong className="text-foreground">Pointillés</strong> : donnée inconnue pour l'un des deux films.
            </li>
          </ul>
        </section>

        <section className="flex flex-col gap-2 text-sm" aria-labelledby="how-score">
          <h3 id="how-score" className="font-heading text-base font-semibold">
            Indices et score
          </h3>
          <ul className="flex flex-col gap-1.5 text-muted-foreground">
            <li>Essais illimités. Bloqué ? Des jokers se débloquent au fil des essais : titre masqué et mots-clés dès 3, slogan et personnages dès 5, visage de la tête d'affiche et affiche floue dès 8, image du film et versions plus nettes dès 10. À toi de choisir lesquels prendre.</li>
            <li>1 000 points au premier essai, 75 de moins par essai, et chaque joker coûte de 75 à 125 points ; jamais moins de 100 si tu trouves. Abandonner donne 0.</li>
            <li>Nouveau film chaque jour à minuit (heure de Paris). Connecté, tu gardes ta série, tes statistiques et les jours passés.</li>
          </ul>
        </section>

        <DialogFooter>
          <Button onClick={() => onOpenChange(false)}>C'est parti</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
