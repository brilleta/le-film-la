import { useQueryClient } from '@tanstack/react-query'
import { Pencil, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { StarRatingInput } from '@/components/StarRating'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { formatRating } from '@/lib/rating'
import { findEntry, myListKey, useMyListChange } from './myListQueries'
import type { MyListEntry } from './types'

const MAX_REVIEW = 2000
/** Les flèches du clavier changent la note par pas : on attend la fin de la saisie avant d'enregistrer. */
const RATING_SAVE_DELAY_MS = 600

/** Note et review d'un titre vu, toutes deux optionnelles. */
export function MyReviewEditor({ entry }: { entry: MyListEntry }) {
  return (
    <div className="space-y-4">
      <RatingField entry={entry} />
      <ReviewField entry={entry} />
    </div>
  )
}

function RatingField({ entry }: { entry: MyListEntry }) {
  const queryClient = useQueryClient()
  const { mutate } = useMyListChange()
  // undefined : on affiche la note enregistrée ; sinon, saisie pas encore envoyée (ou en cours d'envoi).
  const [draft, setDraft] = useState<number | null | undefined>(undefined)
  const pending = useRef<number | null | undefined>(undefined)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const { type, tmdbId } = entry

  const flush = useCallback(() => {
    clearTimeout(timer.current)
    const rating = pending.current
    if (rating === undefined) return
    pending.current = undefined
    // Relue dans le cache au moment d'envoyer : une review enregistrée entre-temps n'est pas écrasée.
    const current = findEntry(queryClient.getQueryData<MyListEntry[]>(myListKey), type, tmdbId)
    if (!current || current.status !== 'WATCHED' || current.rating === rating) {
      setDraft(undefined)
      return
    }
    mutate(
      {
        type,
        tmdbId,
        title: current.title,
        input: { status: 'WATCHED', rating, review: current.review },
        previous: current,
        silent: true,
      },
      { onSettled: () => setDraft(undefined) },
    )
  }, [queryClient, mutate, type, tmdbId])

  // Départ de la page avant la fin du délai : la note est quand même enregistrée.
  useEffect(() => flush, [flush])

  const shown = draft === undefined ? entry.rating : draft

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <span className="text-sm text-muted-foreground">Ta note</span>
      <StarRatingInput
        label="Ta note"
        value={shown}
        onChange={(value) => {
          setDraft(value)
          pending.current = value
          clearTimeout(timer.current)
          timer.current = setTimeout(flush, RATING_SAVE_DELAY_MS)
        }}
      />
      <span className="text-sm tabular-nums" aria-hidden="true">
        {shown === null ? 'Pas encore notée' : formatRating(shown)}
      </span>
    </div>
  )
}

function ReviewField({ entry }: { entry: MyListEntry }) {
  const change = useMyListChange()
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState(entry.review ?? '')
  const fieldId = useId()

  const saveReview = (review: string | null) =>
    change.mutate(
      {
        type: entry.type,
        tmdbId: entry.tmdbId,
        title: entry.title,
        input: { status: 'WATCHED', rating: entry.rating, review },
        previous: entry,
        message: review ? 'Review enregistrée' : 'Review supprimée',
      },
      { onSuccess: () => setEditing(false) },
    )

  if (editing) {
    return (
      <form
        className="space-y-2"
        onSubmit={(event) => {
          event.preventDefault()
          saveReview(text.trim() || null)
        }}
      >
        <label htmlFor={fieldId} className="text-sm text-muted-foreground">
          Ta review
        </label>
        <Textarea
          id={fieldId}
          value={text}
          maxLength={MAX_REVIEW}
          rows={5}
          autoFocus
          placeholder="Ce que tu en as pensé, sans divulgâcher la fin…"
          onChange={(event) => setText(event.target.value)}
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-muted-foreground tabular-nums">
            {text.length} / {MAX_REVIEW}
          </span>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setText(entry.review ?? '')
                setEditing(false)
              }}
            >
              Annuler
            </Button>
            <Button type="submit" size="sm" disabled={change.isPending}>
              Enregistrer
            </Button>
          </div>
        </div>
      </form>
    )
  }

  if (!entry.review) {
    return (
      <Button variant="outline" size="sm" className="glass" onClick={() => setEditing(true)}>
        <Pencil aria-hidden="true" />
        Écrire une review
      </Button>
    )
  }

  return (
    <div className="space-y-2">
      <p className="text-sm text-muted-foreground">Ta review</p>
      <p className="text-sm leading-relaxed whitespace-pre-line">{entry.review}</p>
      <div className="flex gap-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setText(entry.review ?? '')
            setEditing(true)
          }}
        >
          <Pencil aria-hidden="true" />
          Modifier
        </Button>
        <Button variant="ghost" size="sm" disabled={change.isPending} onClick={() => saveReview(null)}>
          <Trash2 aria-hidden="true" />
          Supprimer
        </Button>
      </div>
    </div>
  )
}
