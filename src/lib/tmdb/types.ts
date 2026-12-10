export interface PagedResponse<T> {
  page: number
  results: T[]
  total_pages: number
  total_results: number
}

export interface Genre {
  id: number
  name: string
}

export interface CastMember {
  id: number
  name: string
  character: string
  profile_path: string | null
}

export interface CrewMember {
  id: number
  name: string
  job: string
  department: string
}

/** Personne liée à un titre sans rôle ni poste détaillé (créateurs d'une série). */
export interface PersonRef {
  id: number
  name: string
}

export interface Video {
  id: string
  key: string
  name: string
  site: string
  type: string
  official: boolean
  iso_639_1: string
}

/* Réponses brutes de TMDB : films et séries ne nomment pas leurs champs de la même façon. */

interface TmdbTitle {
  id: number
  overview: string
  poster_path: string | null
  backdrop_path: string | null
  vote_average: number
}

export interface TmdbMovie extends TmdbTitle {
  title: string
  release_date?: string
}

export interface TmdbTv extends TmdbTitle {
  name: string
  first_air_date?: string
}

export type TmdbSearchResult =
  | (TmdbMovie & { media_type: 'movie' })
  | (TmdbTv & { media_type: 'tv' })
  | TmdbSearchPerson

export interface TmdbSearchPerson {
  media_type: 'person'
  id: number
  name: string
  profile_path: string | null
  /** 0 = non renseigné, 1 = femme, 2 = homme, 3 = non binaire. */
  gender: number
  known_for_department: string | null
  popularity: number
  known_for?: ((TmdbMovie & { media_type: 'movie' }) | (TmdbTv & { media_type: 'tv' }))[]
}

/** Personne trouvée par la recherche, prête à afficher. */
export interface PersonSummary {
  id: number
  name: string
  profile_path: string | null
  gender: number
  known_for_department: string | null
  /** Deux ou trois titres qui l'ont fait connaître. */
  knownFor: string[]
}

export interface WatchProvider {
  provider_id: number
  provider_name: string
  logo_path: string
  display_priority: number
}

/** Offres en France (données JustWatch relayées par TMDB) ; chaque type d'offre est absent s'il est vide. */
export interface WatchProviders {
  /** Page TMDB des offres, qui renvoie vers les plateformes. */
  link: string
  flatrate?: WatchProvider[]
  free?: WatchProvider[]
  ads?: WatchProvider[]
  rent?: WatchProvider[]
  buy?: WatchProvider[]
}

interface TmdbDetails {
  tagline: string
  genres: Genre[]
  credits: { cast: CastMember[]; crew: CrewMember[] }
  videos: { results: Video[] }
  /** Ajouté par le back : offres françaises, ou null. */
  watch_providers: WatchProviders | null
  recommendations?: { results: (TmdbSearchResult & { vote_count?: number })[] }
}

export interface TmdbMovieDetails extends TmdbMovie, TmdbDetails {
  runtime: number | null
}

export interface TmdbTvDetails extends TmdbTv, TmdbDetails {
  created_by: PersonRef[]
  number_of_seasons: number
  number_of_episodes: number
}

/* Forme commune utilisée par l'interface. */

export type MediaType = 'movie' | 'tv'

export interface MediaSummary {
  mediaType: MediaType
  id: number
  title: string
  /** Date de sortie d'un film ou de première diffusion d'une série ; vide si TMDB ne la connaît pas. */
  date: string
  overview: string
  poster_path: string | null
  backdrop_path: string | null
  vote_average: number
  /** Recherche IA uniquement : pourquoi ce titre correspond à la description. */
  reason?: string
  /** Ligne secondaire de la carte : rôle(s) dans une filmographie, date de visionnage dans Ma liste… */
  subtitle?: string
}

export interface MediaDetails extends MediaSummary, TmdbDetails {
  /** Films uniquement. */
  runtime: number | null
  /** Séries uniquement. */
  seasons: number | null
  episodes: number | null
  /** Séries uniquement (vide pour un film). */
  createdBy: PersonRef[]
  /** Titres recommandés par TMDB pour ce titre. */
  similar: MediaSummary[]
}

/* Personne (GET /api/people/{id}) : TMDB /person/{id} avec combined_credits. */

interface TmdbPersonCreditBase {
  /** Genres TMDB : 10767 = talk-show, 10763 = actualités. */
  genre_ids: number[]
  vote_count: number
  popularity: number
}

export type TmdbPersonCredit = TmdbPersonCreditBase &
  ((TmdbMovie & { media_type: 'movie' }) | (TmdbTv & { media_type: 'tv' }))

export type TmdbCastCredit = TmdbPersonCredit & { character?: string }

export type TmdbCrewCredit = TmdbPersonCredit & { job: string; department: string }

export interface TmdbPerson {
  id: number
  name: string
  biography: string
  /** Ajouté par le back : "en" quand la biographie française était vide. */
  biography_language?: 'en'
  birthday: string | null
  deathday: string | null
  place_of_birth: string | null
  /** 0 = non renseigné, 1 = femme, 2 = homme, 3 = non binaire. */
  gender: number
  known_for_department: string | null
  profile_path: string | null
  combined_credits: { cast: TmdbCastCredit[]; crew: TmdbCrewCredit[] }
}
