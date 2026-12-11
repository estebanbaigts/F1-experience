import { useEffect, useState } from 'react'
import { uiStore } from '../../app/ui-store'
import { FILM } from '../../director/director'
import { filmStore } from '../../director/film'
import { LIGHT_COUNT, startStore } from '../../director/startSequence'
import { useStore } from '../../lib/store'
import { raceStore } from '../../scenes/race/raceState'
import { SoundToggle } from '../SoundToggle'
import { formatClock, formatCountdown } from './format'
import styles from './RaceHud.module.css'

/** Fictional pre-race countdown: the start is 24 minutes after the visitor arrives. */
const START_IN = 24 * 60
/** Index of the grid act, where the HUD follows the start sequence. */
const GRID_ACT = 1
/** Race distance at Spa (docs/01-research.md). */
const LAPS = 44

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
  const act = useStore(filmStore, (s) => s.act)
  const { clock, countdown } = useRaceClock()
  const start = useStore(startStore, (s) => s)
  const race = useStore(raceStore, (s) => s)
  const session = race.live ? (race.finished ? 'Arrivée' : `Tour ${race.lap} / ${LAPS}`) : (FILM[act]?.session ?? FILM[0].session)

  // In the garage the five lights are the brand mark, lit at the reveal. On the grid they mirror
  // the gantry, which the visitor runs.
  const onGrid = act === GRID_ACT
  const lights = Array.from({ length: LIGHT_COUNT }, (_, i) => (onGrid ? !start.out && i < start.lit : act < GRID_ACT && revealed))
  // In a race act the start is behind us, even for the frame before the race goes live.
  const departure =
    act > GRID_ACT || (onGrid && start.out)
      ? 'Lights out'
      : !onGrid
        ? countdown
        : start.lit > 0
          ? `Feux ${start.lit} / ${LIGHT_COUNT}`
          : 'Grille formée'

  return (
    <header className={styles.root} data-revealed={revealed}>
      <div className={styles.brand}>
        <span className={styles.mark}>Lights Out</span>
        <span className={styles.lights} aria-hidden="true">
          {lights.map((on, i) => (
            <span
              key={i}
              className={styles.light}
              data-on={on}
              style={{ transitionDelay: onGrid ? '0s' : `${0.9 + i * 0.22}s` }}
            />
          ))}
        </span>
        <SoundToggle />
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
        {race.live ? (
          <>
            <div className={styles.cell}>
              <dt>Vitesse</dt>
              <dd className={styles.tabular}>
                {race.speed} km/h{race.overtake && <span className={styles.badge}>Overtake</span>}
              </dd>
            </div>
            <div className={styles.cell} data-priority="low">
              <dt>Écart P1-P2</dt>
              <dd className={`${styles.tabular} ${styles.live}`}>{race.gap < 0 ? '—' : `+${race.gap.toFixed(2)} s`}</dd>
            </div>
          </>
        ) : (
          <div className={styles.cell}>
            <dt>Départ</dt>
            <dd className={`${styles.tabular} ${styles.live}`}>{departure}</dd>
          </div>
        )}
        <div className={styles.cell} data-priority="low">
          <dt>Piste / Air</dt>
          <dd className={styles.tabular}>31° / 24°</dd>
        </div>
      </dl>
    </header>
  )
}
