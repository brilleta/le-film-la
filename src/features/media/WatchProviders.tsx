import { ExternalLink } from 'lucide-react'
import { logoUrl } from '@/lib/tmdb/images'
import type { WatchProvider, WatchProviders as Offers } from '@/lib/tmdb/types'

/** Ordre d'affichage ; gratuit et « avec publicité » sont réunis. */
const GROUPS: { label: string; keys: (keyof Omit<Offers, 'link'>)[] }[] = [
  { label: 'Abonnement', keys: ['flatrate'] },
  { label: 'Gratuit', keys: ['free', 'ads'] },
  { label: 'Location', keys: ['rent'] },
  { label: 'Achat', keys: ['buy'] },
]

function providersOf(offers: Offers, keys: (keyof Omit<Offers, 'link'>)[]) {
  const byId = new Map<number, WatchProvider>()
  for (const key of keys) for (const provider of offers[key] ?? []) byId.set(provider.provider_id, provider)
  return [...byId.values()].sort((a, b) => a.display_priority - b.display_priority)
}

export function WatchProviders({ offers, title }: { offers: Offers | null; title: string }) {
  const groups = offers
    ? GROUPS.map((group) => ({ label: group.label, providers: providersOf(offers, group.keys) })).filter(
        (group) => group.providers.length > 0,
      )
    : []

  return (
    <section aria-labelledby="watch-heading" className="glass space-y-4 rounded-2xl p-5 sm:p-6">
      <h2 id="watch-heading" className="font-heading text-xl font-semibold">
        Où le regarder
      </h2>
      {groups.length === 0 ? (
        <p className="text-sm text-muted-foreground">Aucune offre de streaming, location ou achat connue en France.</p>
      ) : (
        <div className="flex flex-wrap gap-x-8 gap-y-4">
          {groups.map((group) => (
            <div key={group.label} className="space-y-2">
              <h3 className="text-sm text-muted-foreground">{group.label}</h3>
              <ul className="flex flex-wrap gap-2">
                {group.providers.map((provider) => (
                  <li key={provider.provider_id}>
                    <img
                      src={logoUrl(provider.logo_path)}
                      alt={provider.provider_name}
                      title={provider.provider_name}
                      loading="lazy"
                      decoding="async"
                      className="size-11 rounded-xl"
                    />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        {/* Attribution exigée par TMDB pour ces données. */}
        <span>Données JustWatch</span>
        {offers?.link && groups.length > 0 && (
          <a
            href={offers.link}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 underline-offset-4 hover:text-foreground hover:underline"
          >
            Voir les offres pour {title}
            <ExternalLink className="size-3" aria-hidden="true" />
            <span className="sr-only">(nouvel onglet)</span>
          </a>
        )}
      </p>
    </section>
  )
}
