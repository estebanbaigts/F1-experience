import { useEffect } from 'react'
import { uiStore } from '../app/ui-store'
import { ACTS } from '../director/director'
import { filmStore, nextAct, setPaused } from '../director/film'
import { callLightsOut, LIGHT_COUNT, startStore } from '../director/startSequence'
import { useStore } from '../lib/store'
import { leaveGarage } from '../scenes/act1-garage/view'
import { askForLights } from '../scenes/act2-grid/procedure'
import styles from './Controls.module.css'

const GARAGE_ACT = 0
const GRID_ACT = 1

/** Space runs the moment's main action, unless a button already has the focus (it gets Space itself). */
function isTyping(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && (target.closest('button, input, textarea, select, [contenteditable]') !== null)
}

/** The main action of the moment, for the Space bar. */
function primaryAction(): void {
  const { act, paused, ended } = filmStore.get()
  if (ended) return
  if (act === GRID_ACT) {
    const { phase } = startStore.get()
    if (phase === 'waiting') askForLights()
    else if (phase === 'armed') callLightsOut()
  } else if (act > GRID_ACT) setPaused(!paused)
}

/**
 * What the visitor can do at this moment of the film: leave the garage, switch the start lights
 * on, call lights out, pause the race or move on to the next act. Keyboard: Space for the main
 * action, → for the next act during the race.
 */
export function Controls() {
  const revealed = useStore(uiStore, (s) => s.revealed)
  const { act, paused, ended } = useStore(filmStore, (s) => s)
  const start = useStore(startStore, (s) => s)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      if (e.code === 'Space' && !isTyping(e.target)) {
        e.preventDefault()
        primaryAction()
      } else if (e.code === 'ArrowRight' && filmStore.get().act > GRID_ACT && !filmStore.get().ended) {
        nextAct()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  if (ended) return null

  return (
    <div className={styles.root} data-revealed={revealed} role="toolbar" aria-label="Commandes du film">
      {act === GARAGE_ACT && (
        <>
          <p className={styles.hint}>Glisser : tourner · Molette : zoom</p>
          <button type="button" className={styles.primary} onClick={leaveGarage}>
            Rejoindre la grille
          </button>
        </>
      )}

      {act === GRID_ACT && start.phase === 'waiting' && (
        <>
          <p className={styles.hint}>Vous êtes le directeur de course</p>
          <button type="button" className={styles.primary} onClick={askForLights} aria-keyshortcuts="Space">
            Allumer les feux <kbd>Espace</kbd>
          </button>
        </>
      )}
      {act === GRID_ACT && start.phase === 'lighting' && (
        <button type="button" className={styles.primary} disabled aria-live="polite">
          Feux {start.lit} / {LIGHT_COUNT}
        </button>
      )}
      {act === GRID_ACT && start.phase === 'armed' && (
        <button type="button" className={styles.signal} onClick={callLightsOut} aria-keyshortcuts="Space">
          Extinction des feux <kbd>Espace</kbd>
        </button>
      )}

      {act > GRID_ACT && (
        <>
          <button type="button" className={styles.secondary} onClick={() => setPaused(!paused)} aria-keyshortcuts="Space" aria-pressed={paused}>
            {paused ? 'Reprendre' : 'Pause'} <kbd>Espace</kbd>
          </button>
          {act < ACTS.length - 1 && (
            <button type="button" className={styles.secondary} onClick={() => nextAct()} aria-keyshortcuts="ArrowRight">
              Acte suivant <kbd>→</kbd>
            </button>
          )}
        </>
      )}
    </div>
  )
}
