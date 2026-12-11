import { createStore } from '../lib/store'

/** The whole film, as announced to the visitor. `session` is the race moment shown in the HUD. */
export const FILM = [
  { numeral: 'I', title: 'The Garage', session: 'Box · Avant-course' },
  { numeral: 'II', title: 'The Starting Grid', session: 'Grille de départ' },
  { numeral: 'III', title: 'Lights Out', session: 'Tour 1' },
  { numeral: 'IV', title: 'The Battle', session: 'Tour 31' },
  { numeral: 'V', title: 'The Overtake', session: 'Tour 42' },
  { numeral: 'VI', title: 'The Final Lap', session: 'Dernier tour' },
  { numeral: 'VII', title: 'The Finish', session: 'Arrivée' },
] as const

/**
 * The acts, in film order (FILM). Each occupies `screens` viewport heights of scroll; a race act
 * plays about two and a half seconds of race per screen.
 */
export const ACTS = [
  { id: 'garage', screens: 7 },
  { id: 'grid', screens: 7 },
  { id: 'lights-out', screens: 8 },
  { id: 'battle', screens: 5 },
  { id: 'overtake', screens: 6 },
  { id: 'final-lap', screens: 5 },
  { id: 'finish', screens: 6 },
] as const

/** A technical caption shown over a stretch of an act (`from`/`to` in act-local progress). */
export interface Caption {
  readonly from: number
  readonly to: number
  readonly index: string
  readonly title: string
  readonly body: string
}

/** Index of the caption covering `local`, or -1. */
export function captionAt(captions: readonly Caption[], local: number): number {
  return captions.findIndex((c) => local >= c.from && local <= c.to)
}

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
  /** Rounded progress for the interface (0–1, 3 decimals). */
  progress: 0,
})

/** Frame-rate independent exponential smoothing towards `target`. */
export function damp(current: number, target: number, lambda: number, dt: number): number {
  return target + (current - target) * Math.exp(-lambda * dt)
}

const TOTAL_SCREENS = ACTS.reduce((n, a) => n + a.screens, 0)

/** Global progress at which an act starts. */
export function actStart(act: number): number {
  return ACTS.slice(0, act).reduce((n, a) => n + a.screens, 0) / TOTAL_SCREENS
}

/** Global progress of a point `local` (0–1) inside an act. */
export function globalProgress(act: number, local: number): number {
  const span = (ACTS[act]?.screens ?? 0) / TOTAL_SCREENS
  return actStart(act) + Math.min(Math.max(local, 0), 1) * span
}

/** Progress inside a given act, clamped: 0 before it starts, 1 once it is over. */
export function actLocal(act: number, progress: number): number {
  const span = (ACTS[act]?.screens ?? 0) / TOTAL_SCREENS
  if (span === 0) return 0
  return Math.min(Math.max((progress - actStart(act)) / span, 0), 1)
}

/** Maps global progress to the act index and the progress inside that act. */
export function locateAct(progress: number): { act: number; local: number } {
  for (let i = 0; i < ACTS.length; i++) {
    const start = actStart(i)
    const span = ACTS[i]!.screens / TOTAL_SCREENS
    if (progress < start + span || i === ACTS.length - 1) {
      return { act: i, local: Math.min(Math.max((progress - start) / span, 0), 1) }
    }
  }
  return { act: 0, local: 0 }
}
