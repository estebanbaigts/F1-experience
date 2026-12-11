import { L, type Text } from '../../i18n/lang'
import { createStore } from '../../lib/store'

/**
 * How the visitor watches the race: which car, through which camera. Kept from one act to the
 * next; the car is found again by its team.
 */
export type RaceView = 'director' | 'chase' | 'onboard' | 'tv' | 'free'

export const VIEWS: readonly { readonly id: RaceView; readonly label: Text }[] = [
  { id: 'director', label: L('Director', 'Réalisation') },
  { id: 'chase', label: L('Chase', 'Poursuite') },
  { id: 'onboard', label: L('Onboard', 'Embarquée') },
  { id: 'tv', label: L('Trackside', 'Bord de piste') },
  { id: 'free', label: L('Free', 'Libre') },
]

export const raceView = createStore({
  view: 'director' as RaceView,
  /** Team of the car followed, and which of its cars (0: the first in the act), or '' for the act's hero. */
  team: '',
  nth: 0,
})

/** The free camera around the followed car: drag to turn, wheel to come closer. */
export const orbit = {
  /** Around the car, radians: 0 behind it. */
  yaw: 0.6,
  /** Above the ground, radians. */
  pitch: 0.28,
  distance: 9,
}

export const ORBIT_LIMITS = { pitch: [0.03, 1.35], distance: [3.5, 45] } as const

/** The car of `teams` the visitor follows, or `hero` when none (or when its team is not in this act). */
export function followedCar(teams: readonly string[], hero: number): number {
  const { team, nth } = raceView.get()
  if (!team) return hero
  let seen = 0
  for (let i = 0; i < teams.length; i++) {
    if (teams[i] !== team) continue
    if (seen === nth) return i
    seen++
  }
  return teams.indexOf(team) >= 0 ? teams.indexOf(team) : hero
}

/** Follows car `index` of `teams`. The director's cameras pick their own cars: a chosen car gets the chase camera. */
export function followCar(teams: readonly string[], index: number): void {
  const team = teams[index]
  if (team === undefined) return
  const nth = teams.slice(0, index).filter((t) => t === team).length
  const { view } = raceView.get()
  raceView.set({ team, nth, view: view === 'director' ? 'chase' : view })
}

export function setView(view: RaceView): void {
  raceView.set({ view })
}

export function nextView(): void {
  const i = VIEWS.findIndex((v) => v.id === raceView.get().view)
  setView(VIEWS[(i + 1) % VIEWS.length]!.id)
}
