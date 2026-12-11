import { createStore } from '../lib/store'
import { ACTS } from './director'

/**
 * The film runs on its own clock, driven by the visitor's actions instead of the scroll: the
 * garage waits while they look around, the grid waits for them to switch the start lights on and
 * off, then the race plays in real time, act after act, like a broadcast cutting between laps.
 */

export const filmStore = createStore({
  /** Index of the act on stage (ACTS). */
  act: 0,
  /** The clock is stopped: the race freezes. */
  paused: false,
  /** The last act has played to its end. */
  ended: false,
})

/** Per-frame values, mutated outside React: reading them never triggers a render. */
export const filmClock = {
  /** Seconds since the act opened, paused time excluded. */
  time: 0,
  /** How far the act has gone, 0–1, for the chapter strip. */
  local: 0,
  /** Leaving the act: 0 on stage, 1 once it has faded out. */
  exit: 0,
}

/** What a click on one of the current act's slides does (set by the act on stage). */
export const slideHandler: { current: ((index: number) => void) | null } = { current: null }

/** Opens act `act` with its clock at `from` seconds. */
export function goToAct(act: number, from = 0): void {
  filmClock.time = from
  filmClock.local = 0
  filmClock.exit = 0
  filmStore.set({ act: Math.min(Math.max(act, 0), ACTS.length - 1), paused: false, ended: false })
}

/** Moves on to the next act; after the last one, the film has ended. */
export function nextAct(from = 0): void {
  const { act } = filmStore.get()
  if (act < ACTS.length - 1) goToAct(act + 1, from)
  else filmStore.set({ ended: true })
}

export function setPaused(paused: boolean): void {
  filmStore.set({ paused })
}

/** Advances the clock by `dt` seconds of real time, unless paused. Run first in every frame. */
export function tickFilm(dt: number): void {
  if (!filmStore.get().paused) filmClock.time += dt
}
