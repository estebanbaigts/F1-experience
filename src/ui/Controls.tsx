import { useEffect } from 'react'
import { uiStore } from '../app/ui-store'
import { getTeam } from '../data/teams'
import { filmStore, setPaused } from '../director/film'
import { callLightsOut, LIGHT_COUNT, startStore } from '../director/startSequence'
import { L, useT } from '../i18n/lang'
import { useStore } from '../lib/store'
import { leaveGarage } from '../scenes/act1-garage/view'
import { askForLights } from '../scenes/act2-grid/procedure'
import { chooseTeam, RACE_TEAMS, raceDrawStore } from '../scenes/race/draw'
import { nextView, raceView, setView, VIEWS } from '../scenes/race/raceView'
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
 * What the visitor can do at this moment of the film: pick their car and leave the garage,
 * switch the start lights on, call lights out, pause the race, change camera. Keyboard: Space for the main action; during
 * the race C for the next camera (and 1 to 9 in the timing tower for the car).
 */
export function Controls() {
  const revealed = useStore(uiStore, (s) => s.revealed)
  // The garage hint goes once the visitor has tried the camera.
  const explored = useStore(uiStore, (s) => s.explored)
  const { act, paused, ended } = useStore(filmStore, (s) => s)
  const start = useStore(startStore, (s) => s)
  const view = useStore(raceView, (s) => s.view)
  const team = useStore(raceDrawStore, (s) => s.team)
  const t = useT()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      if (e.code === 'Space' && !isTyping(e.target)) {
        e.preventDefault()
        primaryAction()
      } else if (filmStore.get().act > GRID_ACT && !filmStore.get().ended && e.code === 'KeyC') nextView()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  if (ended) return null
  const racing = act > GRID_ACT
  const current = VIEWS.find((v) => v.id === view)
  const label = current ? t(current.label) : ''
  const space = <kbd>{t(L('Space', 'Espace'))}</kbd>

  return (
    <>
      {racing && (
        <div className={styles.cameras} data-revealed={revealed}>
          <div className={styles.views} role="group" aria-label={t(L('Camera', 'Caméra'))} aria-keyshortcuts="C">
            {VIEWS.map((v) => (
              <button key={v.id} type="button" className={styles.view} aria-pressed={v.id === view} onClick={() => setView(v.id)}>
                {t(v.label)}
              </button>
            ))}
          </div>
          {/* A phone has no room for five buttons: one button goes through the cameras. */}
          <button type="button" className={styles.cycle} onClick={nextView} aria-label={t(L(`Next camera (now: ${label})`, `Caméra suivante (actuelle : ${label})`))}>
            {t(L('Camera', 'Caméra'))}: {label}
          </button>
          {view === 'free' && <p className={styles.hint}>{t(L('Drag: orbit · Wheel: distance', 'Glisser : tourner autour · Molette : distance'))}</p>}
        </div>
      )}
      <div className={styles.root} data-revealed={revealed} role="toolbar" aria-label={t(L('Film controls', 'Commandes du film'))}>
        {act === GARAGE_ACT && (
          <>
            {/* The visitor's car: the one in the garage, and the one they follow in the race. */}
            <div className={styles.cars} role="group" aria-label={t(L('Your car', 'Votre voiture'))}>
              {RACE_TEAMS.map((id) => {
                const option = getTeam(id)
                return (
                  <button key={id} type="button" className={styles.car} aria-pressed={id === team} onClick={() => chooseTeam(id)}>
                    <span className={styles.swatch} style={{ background: option.colour }} aria-hidden="true" />
                    {option.short}
                  </button>
                )
              })}
            </div>
            {!explored && <p className={styles.hint}>{t(L('Drag: rotate · Wheel: zoom', 'Glisser : tourner · Molette : zoom'))}</p>}
            <button type="button" className={styles.primary} onClick={leaveGarage}>
              {t(L('Go to the grid', 'Rejoindre la grille'))}
            </button>
          </>
        )}

        {act === GRID_ACT && start.phase === 'waiting' && (
          <button type="button" className={styles.primary} onClick={askForLights} aria-keyshortcuts="Space">
            {t(L('Switch on the lights', 'Allumer les feux'))} {space}
          </button>
        )}
        {act === GRID_ACT && start.phase === 'lighting' && (
          <button type="button" className={styles.primary} disabled aria-live="polite">
            {t(L('Lights', 'Feux'))} {start.lit} / {LIGHT_COUNT}
          </button>
        )}
        {act === GRID_ACT && start.phase === 'armed' && (
          <button type="button" className={styles.signal} onClick={callLightsOut} aria-keyshortcuts="Space">
            {t(L('Lights out', 'Extinction des feux'))} {space}
          </button>
        )}

        {racing && (
          <button type="button" className={styles.secondary} onClick={() => setPaused(!paused)} aria-keyshortcuts="Space" aria-pressed={paused}>
            {t(paused ? L('Resume', 'Reprendre') : L('Pause'))} {space}
          </button>
        )}
      </div>
    </>
  )
}
