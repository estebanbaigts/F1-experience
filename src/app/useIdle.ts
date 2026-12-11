import { useEffect, useState } from 'react'

/** Seconds without a touch, a move of the mouse or a key before the interface steps aside. */
export const IDLE_AFTER = 3

/**
 * True once the visitor has left the screen alone for a while: the interface fades out so the
 * film has the whole screen. Any touch, mouse move or key brings it back. Only counts while
 * `active` (the race playing); otherwise always false.
 */
export function useIdle(active: boolean): boolean {
  const [idle, setIdle] = useState(false)
  useEffect(() => {
    if (!active) return
    let timer = 0
    const rest = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => setIdle(true), IDLE_AFTER * 1000)
    }
    const wake = () => {
      setIdle(false)
      rest()
    }
    const events = ['pointermove', 'pointerdown', 'keydown', 'wheel'] as const
    events.forEach((e) => window.addEventListener(e, wake, { passive: true }))
    rest()
    return () => {
      window.clearTimeout(timer)
      events.forEach((e) => window.removeEventListener(e, wake))
      setIdle(false)
    }
  }, [active])
  return active && idle
}
