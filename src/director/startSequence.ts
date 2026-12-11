import { createStore } from '../lib/store'
import { filmClock } from './film'

/**
 * The start procedure of Act II, run by the visitor as race director.
 *
 * In a race the five red lights come on one per second, then all go out together after a delay
 * the race director keeps unpredictable (sources: docs/01-research.md). Here the visitor
 * switches the lights on, watches them come on at the real pace, and calls lights out.
 */
export const START = {
  /** Seconds between two lights. */
  gap: 1,
  /** Shortest wait after the fifth light before lights out can be called, seconds. */
  hold: 0.2,
} as const

export const LIGHT_COUNT = 5

/** Times on the act's clock (filmClock.time), null until the visitor acts. */
export interface StartProcedure {
  /** When the first light comes on. */
  firstLight: number | null
  /** When the lights went out. */
  out: number | null
}

/** waiting: lights off, nobody asked yet; lighting: coming on; armed: five on, lights out may be called. */
export type StartPhase = 'waiting' | 'lighting' | 'armed' | 'out'

export interface StartState {
  /** Red lights currently on (0–5). */
  readonly lit: number
  /** The lights have gone out: the race has started. */
  readonly out: boolean
  readonly phase: StartPhase
}

export function startState(procedure: StartProcedure, time: number): StartState {
  if (procedure.out !== null && time >= procedure.out) return { lit: 0, out: true, phase: 'out' }
  if (procedure.firstLight === null) return { lit: 0, out: false, phase: 'waiting' }
  const since = time - procedure.firstLight
  const lit = since < 0 ? 0 : Math.min(LIGHT_COUNT, Math.floor(since / START.gap) + 1)
  const armed = since >= (LIGHT_COUNT - 1) * START.gap + START.hold
  return { lit, out: false, phase: armed ? 'armed' : 'lighting' }
}

/** The procedure of the grid on stage. */
export const procedure: StartProcedure = { firstLight: null, out: null }

export function resetStart(): void {
  procedure.firstLight = null
  procedure.out = null
  startStore.set({ lit: 0, out: false, phase: 'waiting' })
}

/** The visitor switches the lights on: the first one comes on after `delay` seconds. */
export function switchOnLights(delay = 0): void {
  if (procedure.firstLight === null) procedure.firstLight = filmClock.time + delay
}

/** The visitor calls lights out: only once all five are on. Returns whether it was accepted. */
export function callLightsOut(): boolean {
  if (startState(procedure, filmClock.time).phase !== 'armed') return false
  procedure.out = filmClock.time
  return true
}

/** Published by the grid scene, read by the HUD and the controls. Changes only when a light changes. */
export const startStore = createStore<StartState>({ lit: 0, out: false, phase: 'waiting' })
