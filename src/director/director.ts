import { createStore } from '../lib/store'

/**
 * The film's structure. Each act occupies `screens` viewport heights of scroll.
 * Acts not built yet are not listed: the page never scrolls into an empty scene.
 */
export const ACTS = [{ id: 'garage', numeral: 'I', title: 'The Garage', screens: 7 }] as const

export const TOTAL_ACTS = 7

/**
 * Per-frame values, mutated outside React: reading them never triggers a render.
 * `target` comes from the scroll position, `progress` follows it with damping.
 */
export const directorFrame = {
  target: 0,
  progress: 0,
}

/** Coarse state for the DOM interface: changes a few times per act, not every frame. */
export const directorStore = createStore({
  act: 0,
  /** Index of the current caption in the act, or -1. */
  caption: -1,
  /** Rounded progress for the progress bar (0–1, 2 decimals). */
  progress: 0,
})

/** Frame-rate independent exponential smoothing towards `target`. */
export function damp(current: number, target: number, lambda: number, dt: number): number {
  return target + (current - target) * Math.exp(-lambda * dt)
}

/** Maps global progress to the act index and the progress inside that act. */
export function locateAct(progress: number): { act: number; local: number } {
  const total = ACTS.reduce((n, a) => n + a.screens, 0)
  let start = 0
  for (let i = 0; i < ACTS.length; i++) {
    const span = ACTS[i]!.screens / total
    if (progress <= start + span || i === ACTS.length - 1) {
      return { act: i, local: Math.min(Math.max((progress - start) / span, 0), 1) }
    }
    start += span
  }
  return { act: 0, local: 0 }
}
