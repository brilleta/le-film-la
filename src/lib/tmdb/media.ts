import type {
  MediaDetails,
  MediaSummary,
  PersonSummary,
  TmdbMovie,
  TmdbMovieDetails,
  TmdbSearchResult,
  TmdbTv,
  TmdbTvDetails,
} from './types'

export function movieSummary(movie: TmdbMovie): MediaSummary {
  return {
    mediaType: 'movie',
    id: movie.id,
    title: movie.title,
    date: movie.release_date ?? '',
    overview: movie.overview,
    poster_path: movie.poster_path,
    backdrop_path: movie.backdrop_path,
    vote_average: movie.vote_average,
  }
}

export function tvSummary(tv: TmdbTv): MediaSummary {
  return {
    mediaType: 'tv',
    id: tv.id,
    title: tv.name,
    date: tv.first_air_date ?? '',
    overview: tv.overview,
    poster_path: tv.poster_path,
    backdrop_path: tv.backdrop_path,
    vote_average: tv.vote_average,
  }
}

/** La recherche multi renvoie aussi des personnes : seuls les films et les séries sont gardés. */
export function searchResultsToMedia(results: TmdbSearchResult[]): MediaSummary[] {
  return results.flatMap((result) => {
    if (result.media_type === 'movie') return movieSummary(result)
    if (result.media_type === 'tv') return tvSummary(result)
    return []
  })
}

const MAX_PEOPLE = 6
/**
 * Popularité TMDB minimale : « dune » renvoie des homonymes à 0,4 qui passeraient avant les films Dune,
 * alors que Juliette Binoche est à 3,3 et Glenn Ford à 1,7 (relevés de décembre 2026).
 */
const MIN_PERSON_POPULARITY = 1

/** Personnes de la recherche multi, les plus connues d'abord, sans les homonymes obscurs. */
export function searchResultsToPeople(results: TmdbSearchResult[]): PersonSummary[] {
  return results
    .flatMap((result) => (result.media_type === 'person' ? [result] : []))
    .filter((person) => person.popularity >= MIN_PERSON_POPULARITY)
    .sort((a, b) => b.popularity - a.popularity)
    .slice(0, MAX_PEOPLE)
    .map((person) => ({
      id: person.id,
      name: person.name,
      profile_path: person.profile_path,
      gender: person.gender,
      known_for_department: person.known_for_department,
      knownFor: (person.known_for ?? []).slice(0, 3).map((title) => (title.media_type === 'movie' ? title.title : title.name)),
    }))
}

/**
 * L'ordre des recommandations TMDB met souvent en tête des titres obscurs (Paycheck avant Minority Report
 * pour Inception) : les plus votés d'abord donne des suggestions plus parlantes.
 */
function similarTitles(results: (TmdbSearchResult & { vote_count?: number })[] = []) {
  const votes = (result: { vote_count?: number }) => result.vote_count ?? 0
  return searchResultsToMedia(results.toSorted((a, b) => votes(b) - votes(a)))
}

export function movieDetails(movie: TmdbMovieDetails): MediaDetails {
  return {
    ...movieSummary(movie),
    tagline: movie.tagline,
    genres: movie.genres,
    credits: movie.credits,
    videos: movie.videos,
    watch_providers: movie.watch_providers ?? null,
    runtime: movie.runtime,
    seasons: null,
    episodes: null,
    createdBy: [],
    similar: similarTitles(movie.recommendations?.results),
  }
}

export function tvDetails(tv: TmdbTvDetails): MediaDetails {
  return {
    ...tvSummary(tv),
    tagline: tv.tagline,
    genres: tv.genres,
    credits: tv.credits,
    videos: tv.videos,
    watch_providers: tv.watch_providers ?? null,
    runtime: null,
    seasons: tv.number_of_seasons,
    episodes: tv.number_of_episodes,
    createdBy: tv.created_by ?? [],
    similar: similarTitles(tv.recommendations?.results),
  }
}
