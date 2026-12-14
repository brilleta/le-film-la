import { useQuery } from '@tanstack/react-query'
import { Film, LoaderCircle, Search } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react'
import { Input } from '@/components/ui/input'
import { posterUrl } from '@/lib/tmdb/images'
import { cn } from '@/lib/utils'
import { dailySearchOptions } from './dailyQueries'
import type { DailyMovie } from './types'

// Même délai que la recherche classique
const DEBOUNCE_MS = 300

interface GuessInputProps {
  guessedIds: Set<number>
  pending: boolean
  onGuess: (movie: DailyMovie) => void
  placeholder?: string
}

/** Champ d'essai : autocomplétion sur tous les films TMDB (combobox ARIA, flèches + Entrée, Échap pour fermer). */
export function GuessInput({ guessedIds, pending, onGuess, placeholder = 'Propose un film…' }: GuessInputProps) {
  const [value, setValue] = useState('')
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const debounceTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const listId = useId()
  const { data: results = [], isFetching } = useQuery(dailySearchOptions(query))
  const showList = open && query.length > 0 && value.trim().length > 0

  useEffect(() => () => clearTimeout(debounceTimer.current), [])

  const optionId = (index: number) => `${listId}-option-${index}`
  const isSelectable = (movie: DailyMovie) => !guessedIds.has(movie.tmdbId)

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const next = event.target.value
    setValue(next)
    setOpen(true)
    setActiveIndex(-1)
    clearTimeout(debounceTimer.current)
    debounceTimer.current = setTimeout(() => setQuery(next.trim()), DEBOUNCE_MS)
  }

  const choose = (movie: DailyMovie) => {
    if (!isSelectable(movie) || pending) return
    onGuess(movie)
    clearTimeout(debounceTimer.current)
    setValue('')
    setQuery('')
    setOpen(false)
    setActiveIndex(-1)
  }

  const move = (step: 1 | -1) => {
    if (results.length === 0) return
    let index = activeIndex
    for (let tries = 0; tries < results.length; tries++) {
      index = (index + step + results.length) % results.length
      if (isSelectable(results[index])) break
    }
    setActiveIndex(index)
    setOpen(true)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      move(1)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      move(-1)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      const movie = results[activeIndex] ?? results.find(isSelectable)
      if (showList && movie) choose(movie)
    } else if (event.key === 'Escape') {
      setOpen(false)
      setActiveIndex(-1)
    }
  }

  return (
    <div className="relative">
      <div className="glass relative rounded-2xl p-2 transition-shadow focus-within:shadow-[0_0_40px_oklch(0.83_0.15_80/18%)]">
        {pending || isFetching ? (
          <LoaderCircle
            className="pointer-events-none absolute top-1/2 left-5 size-5 -translate-y-1/2 animate-spin text-muted-foreground"
            aria-hidden="true"
          />
        ) : (
          <Search
            className="pointer-events-none absolute top-1/2 left-5 size-5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
        )}
        <Input
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showList && activeIndex >= 0 ? optionId(activeIndex) : undefined}
          aria-label="Proposer un film"
          value={value}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          placeholder={placeholder}
          autoComplete="off"
          maxLength={100}
          enterKeyHint="go"
          disabled={pending}
          className="h-11 rounded-xl border-transparent bg-transparent pl-10 text-base md:text-base dark:bg-transparent"
        />
      </div>

      <ul
        id={listId}
        role="listbox"
        aria-label="Films proposés"
        hidden={!showList}
        className="glass absolute inset-x-0 top-full z-30 mt-2 max-h-96 overflow-y-auto rounded-2xl p-1.5"
      >
        {results.length === 0 && !isFetching && (
          <li className="px-3 py-2 text-sm text-muted-foreground" role="presentation">
            Aucun film trouvé
          </li>
        )}
        {results.map((movie, index) => {
          const guessed = !isSelectable(movie)
          const poster = posterUrl(movie.posterPath, 'w185')
          return (
            <li
              key={movie.tmdbId}
              id={optionId(index)}
              role="option"
              aria-selected={index === activeIndex}
              aria-disabled={guessed}
              // mousedown : le champ garde le focus (sinon onBlur fermerait la liste avant le clic)
              onMouseDown={(event) => {
                event.preventDefault()
                choose(movie)
              }}
              onMouseEnter={() => !guessed && setActiveIndex(index)}
              className={cn(
                'flex cursor-pointer items-center gap-3 rounded-xl px-2 py-1.5',
                index === activeIndex && 'bg-accent',
                guessed && 'cursor-not-allowed opacity-50',
              )}
            >
              {poster ? (
                <img src={poster} alt="" loading="lazy" className="h-12 w-8 shrink-0 rounded object-cover" />
              ) : (
                <span className="flex h-12 w-8 shrink-0 items-center justify-center rounded bg-muted">
                  <Film className="size-4 text-muted-foreground" aria-hidden="true" />
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{movie.title}</span>
                <span className="block text-xs text-muted-foreground">
                  {movie.year ?? 'Année inconnue'}
                  {guessed && ' · déjà proposé'}
                </span>
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
