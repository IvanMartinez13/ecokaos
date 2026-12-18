import { useEffect, useMemo, useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import type { NarrativeSource } from '../types/index'

// Animate newly received text. An already saved story can be read immediately.
export function useNarrativeArrival(source: NarrativeSource | undefined) {
  const waited = useRef(source === undefined)
  useEffect(() => {
    if (source === undefined) waited.current = true
  }, [source])
  return source === 'ai' && waited.current
}

export function NarrativeText({ text, animate = false }: { text: string; animate?: boolean }) {
  const reducedMotion = useReducedMotion()
  const enabled = animate && !reducedMotion
  const characters = useMemo(() => Array.from(text), [text])
  const first = Math.min(7, characters.length)
  const [reveal, setReveal] = useState(() => ({ text, count: enabled ? first : characters.length }))
  const count = enabled ? (reveal.text === text ? reveal.count : first) : characters.length
  const writing = count < characters.length

  useEffect(() => {
    if (!enabled || characters.length <= first) {
      setReveal({ text, count: characters.length })
      return
    }

    // Long stories finish in a few seconds. Keep the final layout reserved as text appears.
    const duration = Math.min(3200, Math.max(420, characters.length * 22))
    const started = performance.now()
    const timer = window.setInterval(() => {
      const elapsed = performance.now() - started
      const next = Math.min(characters.length, first + Math.floor((elapsed / duration) * characters.length))
      setReveal({ text, count: next })
      if (next === characters.length) window.clearInterval(timer)
    }, 30)
    setReveal({ text, count: first })
    return () => window.clearInterval(timer)
  }, [text, characters.length, first, enabled])

  if (!writing) return <span className="narrative-static">{text}</span>

  return (
    <span className="narrative-typing">
      <span className="narrative-measure" aria-hidden="true">
        {text}
      </span>
      <span className="narrative-reveal" aria-hidden="true">
        {characters.slice(0, count).join('')}
      </span>
      <span className="sr-only">{text}</span>
    </span>
  )
}
