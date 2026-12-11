import { useEffect, useState } from 'react'
import { getTeam } from '../../data/teams'
import { filmStore } from '../../director/film'
import { L, useT } from '../../i18n/lang'
import { useStore } from '../../lib/store'
import { currentLap, RACE_ACT } from '../../scenes/race/lap'
import { raceStore } from '../../scenes/race/raceState'
import { followCar } from '../../scenes/race/raceView'
import styles from './TimingTower.module.css'

/**
 * Broadcast-style timing tower: the cars of the act in race order, with their gap to the leader.
 * A car's line is a button: the cameras follow it. Keys 1 to 9 pick the car in that position.
 * On a phone it keeps the top three and the followed car; its head opens the whole order.
 */
export function TimingTower() {
  const live = useStore(raceStore, (s) => s.live)
  const tower = useStore(raceStore, (s) => s.tower)
  const focus = useStore(raceStore, (s) => s.focus)
  const act = useStore(filmStore, (s) => s.act)
  const race = act === RACE_ACT && live ? currentLap() : undefined
  const teams = race?.scenario.cars.map((c) => c.team) ?? []
  const [open, setOpen] = useState(false)
  const t = useT()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || !/^Digit[1-9]$/.test(e.code)) return
      const row = raceStore.get().tower[Number(e.code.slice(5)) - 1]
      const current = filmStore.get().act === RACE_ACT ? currentLap() : undefined
      if (row && current && raceStore.get().live) followCar(current.scenario.cars.map((c) => c.team), row.car)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  if (!live || !race || tower.length === 0) return null

  return (
    <aside className={styles.root} data-open={open} aria-label={t(L('Standings: pick the car to follow', 'Classement : choisir la voiture suivie'))}>
      <button type="button" className={styles.head} aria-expanded={open} onClick={() => setOpen(!open)}>
        {t(L('Lap', 'Tour'))} {race.lap}
        <span className={styles.more} aria-hidden="true">
          {open ? '−' : '+'}
        </span>
      </button>
      <ol className={styles.rows}>
        {tower.map((row, position) => {
          const team = getTeam(row.team)
          // Two cars of the same team in the act: number them in grid order.
          const twin = teams.filter((t) => t === row.team).length > 1
          const nth = teams.slice(0, row.car).filter((t) => t === row.team).length + 1
          return (
            <li key={row.car} data-extra={position >= 3 && row.car !== focus}>
              <button
                type="button"
                className={styles.row}
                data-focus={row.car === focus}
                aria-pressed={row.car === focus}
                aria-keyshortcuts={position < 9 ? String(position + 1) : undefined}
                onClick={() => followCar(teams, row.car)}
              >
                <span className={styles.position}>{position + 1}</span>
                <span className={styles.colour} style={{ background: team.colour }} aria-hidden="true" />
                <span className={styles.code} title={team.name}>
                  {team.code}
                  {twin && <span className={styles.nth}>{nth}</span>}
                </span>
                <span className={styles.gap}>{position === 0 ? t(L('Leader', 'Tête')) : `+${row.gap.toFixed(1)}`}</span>
              </button>
            </li>
          )
        })}
      </ol>
    </aside>
  )
}
