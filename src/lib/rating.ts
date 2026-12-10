const ratingFormat = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 })

/** « 3,5/5 » */
export const formatRating = (rating: number) => `${ratingFormat.format(rating)}/5`

/** « 3,5 étoiles sur 5 », pour les lecteurs d'écran. */
export const spokenRating = (rating: number) => `${ratingFormat.format(rating)} étoiles sur 5`
