/** Postes techniques TMDB (toujours en anglais, même en fr-FR) traduits pour l'affichage. */
const JOB_LABELS: Record<string, string> = {
  Director: 'Réalisation',
  Screenplay: 'Scénario',
  Writer: 'Scénario',
  Teleplay: 'Scénario',
  Story: 'Histoire',
  Novel: 'Œuvre originale',
  Book: 'Œuvre originale',
  Author: 'Œuvre originale',
  Characters: 'Personnages',
  Creator: 'Création',
  Producer: 'Production',
  'Executive Producer': 'Production exécutive',
  'Co-Producer': 'Coproduction',
  'Original Music Composer': 'Musique',
  Music: 'Musique',
  'Director of Photography': 'Image',
  Editor: 'Montage',
  Casting: 'Casting',
  Thanks: 'Remerciements',
}

/** Poste traduit, ou le libellé TMDB d'origine pour les postes rares. */
export const jobLabel = (job: string) => JOB_LABELS[job] ?? job

/** Postes mis en avant sur une fiche, dans cet ordre (les assistants et le reste de l'équipe sont ignorés). */
export const KEY_JOBS: Record<string, string> = {
  Director: 'Réalisation',
  Screenplay: 'Scénario',
  Writer: 'Scénario',
  Teleplay: 'Scénario',
  Story: 'Histoire',
  Novel: 'Œuvre originale',
  Book: 'Œuvre originale',
  Author: 'Œuvre originale',
}
