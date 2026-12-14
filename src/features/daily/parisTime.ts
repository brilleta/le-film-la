/** Le jour de jeu change à minuit, heure de Paris, quel que soit le fuseau du navigateur. */
const PARIS = 'Europe/Paris'

const dateParts = new Intl.DateTimeFormat('en-CA', {
  timeZone: PARIS,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

const offsetFormat = new Intl.DateTimeFormat('en-US', { timeZone: PARIS, timeZoneName: 'longOffset' })

/** Décalage de Paris par rapport à UTC à cet instant, en millisecondes (1 h l'hiver, 2 h l'été). */
function parisOffsetMs(instant: Date) {
  const name = offsetFormat.formatToParts(instant).find((part) => part.type === 'timeZoneName')?.value ?? 'GMT'
  const match = /GMT([+-])(\d{2}):(\d{2})/.exec(name)
  if (!match) return 0
  const sign = match[1] === '-' ? -1 : 1
  return sign * (Number(match[2]) * 60 + Number(match[3])) * 60_000
}

/** Instant du prochain minuit à Paris (changements d'heure compris). */
export function nextParisMidnight(now = new Date()) {
  const parts = Object.fromEntries(dateParts.formatToParts(now).map((part) => [part.type, part.value]))
  const nextDayUtc = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day) + 1)
  // Le changement d'heure a lieu la nuit du dimanche à 1 h UTC : à 0 h UTC, le décalage est déjà celui de minuit.
  return nextDayUtc - parisOffsetMs(new Date(nextDayUtc))
}
