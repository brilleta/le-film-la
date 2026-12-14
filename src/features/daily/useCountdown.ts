import { useEffect, useRef, useState } from 'react'

/** Millisecondes restantes jusqu'à `target`, mises à jour chaque seconde ; `onEnd` appelé une fois à zéro. */
export function useCountdown(target: number, onEnd?: () => void) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  const remaining = Math.max(0, target - now)
  const ended = remaining === 0
  const onEndRef = useRef(onEnd)

  useEffect(() => {
    onEndRef.current = onEnd
  })

  useEffect(() => {
    if (ended) onEndRef.current?.()
  }, [ended])

  return remaining
}

export function formatDuration(ms: number) {
  const totalSeconds = Math.floor(ms / 1000)
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${pad(Math.floor(totalSeconds / 3600))}:${pad(Math.floor((totalSeconds % 3600) / 60))}:${pad(totalSeconds % 60)}`
}
