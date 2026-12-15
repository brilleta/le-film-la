import { Clapperboard, Image, ImagePlus, Quote, ScanFace, Tags, Type, UserRound, Users } from 'lucide-react'
import type { Joker } from './types'

export const jokerMeta: Record<Joker, { label: string; icon: typeof Type }> = {
  TITLE: { label: 'Titre masqué', icon: Type },
  KEYWORDS: { label: 'Mots-clés', icon: Tags },
  TAGLINE: { label: 'Slogan', icon: Quote },
  CHARACTERS: { label: 'Personnages', icon: Users },
  FACE_BLURRED: { label: 'Visage flou', icon: ScanFace },
  POSTER_BLURRED: { label: 'Affiche floue', icon: Image },
  STILL: { label: 'Image du film', icon: Clapperboard },
  FACE: { label: 'Visage net', icon: UserRound },
  POSTER: { label: 'Affiche plus nette', icon: ImagePlus },
}

/** Recopié de `ScoreCalculator` (back) : 1 000 au premier essai, −75 par essai suivant, −coût des jokers, 100 min. */
export function possibleScore(attemptsDone: number, penalty: number) {
  return Math.max(100, 1000 - 75 * attemptsDone - penalty)
}
