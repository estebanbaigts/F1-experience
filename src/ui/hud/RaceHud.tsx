import { useEffect, useState } from 'react'
import { uiStore } from '../../app/ui-store'
import { directorStore, FILM } from '../../director/director'
import { useStore } from '../../lib/store'
import { formatClock, formatCountdown } from './format'
import styles from './RaceHud.module.css'

/** Fictional pre-race countdown: the start is 24 minutes after the visitor arrives. */
const START_IN = 24 * 60
const LIGHTS = 5

/** Ticks once per second; the start time is fixed on mount. */
function useRaceClock() {
  const [state, setState] = useState(() => ({ now: new Date(), startAt: Date.now() + START_IN * 1000 }))
  useEffect(() => {
    const id = window.setInterval(() => setState((s) => ({ ...s, now: new Date() })), 1000)
    return () => window.clearInterval(id)
  }, [])
  return { clock: formatClock(state.now), countdown: formatCountdown((state.startAt - state.now.getTime()) / 1000) }
}

/**
 * Broadcast-style top bar: wordmark, race session, local time, start countdown, conditions.
 * Stays for the whole film; the session follows the act.
 */
export function RaceHud() {
  const revealed = useStore(uiStore, (s) => s.revealed)
  const act = useStore(directorStore, (s) => s.act)
  const { clock, countdown } = useRaceClock()
  const session = FILM[act]?.session ?? FILM[0].session

  return (
    <header className={styles.root} data-revealed={revealed}>
      <div className={styles.brand}>
        <span className={styles.mark}>Lights Out</span>
        <span className={styles.lights} aria-hidden="true">
          {Array.from({ length: LIGHTS }, (_, i) => (
            <span key={i} className={styles.light} style={{ transitionDelay: `${0.9 + i * 0.22}s` }} />
          ))}
        </span>
      </div>

      <dl className={styles.data}>
        <div className={styles.cell} data-priority="low">
          <dt>Session</dt>
          <dd>{session}</dd>
        </div>
        <div className={styles.cell} data-priority="low">
          <dt>Heure locale</dt>
          <dd className={styles.tabular}>{clock}</dd>
        </div>
        <div className={styles.cell}>
          <dt>Départ</dt>
          <dd className={`${styles.tabular} ${styles.live}`}>{countdown}</dd>
        </div>
        <div className={styles.cell} data-priority="low">
          <dt>Piste / Air</dt>
          <dd className={styles.tabular}>31° / 24°</dd>
        </div>
      </dl>
    </header>
  )
}
