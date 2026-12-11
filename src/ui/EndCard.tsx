import { L, useT } from '../i18n/lang'
import { useStore } from '../lib/store'
import { filmStore, goToAct } from '../director/film'
import { getTeam } from '../data/teams'
import { raceDrawStore, redraw } from '../scenes/race/draw'
import { raceStore } from '../scenes/race/raceState'
import styles from './EndCard.module.css'

/** The grid: a race starts again from the lights. */
const GRID_ACT = 1

/** Shown once the lap is over: who won, and ways to watch again. */
export function EndCard() {
  const visible = useStore(filmStore, (s) => s.ended)
  const tower = useStore(raceStore, (s) => s.tower)
  const winner = tower[0] ? getTeam(tower[0].team) : undefined
  const team = useStore(raceDrawStore, (s) => s.team)
  const place = tower.findIndex((row) => row.team === team)
  const t = useT()

  return (
    <section className={styles.root} data-visible={visible} aria-hidden={!visible}>
      <p className={styles.kicker}>{t(L('Finish', 'Arrivée'))}</p>
      <h2 className={styles.title}>{winner ? winner.name : 'Lights Out'}</h2>
      {place >= 0 && <p className={styles.next}>
          {t(L('Your car', 'Votre voiture'))} : P{place + 1}
        </p>}
      <div className={styles.actions}>
        <button
          className={styles.replay}
          type="button"
          onClick={() => {
            redraw()
            goToAct(GRID_ACT)
          }}
          tabIndex={visible ? 0 : -1}
        >
          {t(L('New race', 'Nouvelle course'))}
        </button>
        <button className={styles.replay} type="button" onClick={() => goToAct(GRID_ACT)} tabIndex={visible ? 0 : -1}>
          {t(L('Watch it again', 'Revoir celle-ci'))}
        </button>
        <button className={styles.replay} type="button" onClick={() => goToAct(0)} tabIndex={visible ? 0 : -1}>
          {t(L('Change car', 'Changer de voiture'))}
        </button>
      </div>
    </section>
  )
}
