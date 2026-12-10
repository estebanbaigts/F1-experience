import { createStore } from '../lib/store'

/**
 * The start procedure of Act II, in act-local progress (0–1).
 *
 * In a race the five red lights come on one per second, then all go out together after a
 * delay the race director keeps unpredictable (sources: docs/01-research.md). Here each light
 * is a step of scroll, so the visitor sets the rhythm and holds the final wait.
 */
export const START = {
  /** Countdown shown in the HUD when the act opens, in seconds. */
  countdown: 90,
  /** Act progress at which each of the five lights comes on. */
  lightsOn: [0.62, 0.67, 0.72, 0.77, 0.82],
  /** Act progress at which all lights go out: the start. */
  lightsOut: 0.92,
} as const

export const LIGHT_COUNT = START.lightsOn.length

export interface StartState {
  /** Red lights currently on (0–5). */
  readonly lit: number
  /** The lights have gone out: the race has started. */
  readonly out: boolean
  /** Whole seconds left on the HUD countdown before the first light. */
  readonly countdown: number
}

export function startState(local: number): StartState {
  const out = local >= START.lightsOut
  const lit = out ? 0 : START.lightsOn.filter((at) => local >= at).length
  const first = START.lightsOn[0]
  const remaining = Math.min(Math.max(1 - local / first, 0), 1)
  return { lit, out, countdown: Math.ceil(remaining * START.countdown) }
}

/** Published by the grid scene, read by the HUD. Changes only when a light or a second changes. */
export const startStore = createStore<StartState>({ lit: 0, out: false, countdown: START.countdown })
