import { createStore } from '../lib/store'

/** The whole film, as announced to the visitor. `session` is the race moment shown in the HUD. */
export const FILM = [
  { numeral: 'I', title: 'The Garage', session: 'Avant-course' },
  { numeral: 'II', title: 'The Grid', session: 'Grille de départ' },
  { numeral: 'III', title: 'The Lap', session: 'Course' },
] as const

/** The acts, in film order (FILM): the garage, the grid, then one lap of racing in one take. */
export const ACTS = [{ id: 'garage' }, { id: 'grid' }, { id: 'race' }] as const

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

/** Coarse state for the DOM interface: changes a few times per act, not every frame. */
export const directorStore = createStore({
  /** Index of the current caption in the act, or -1. */
  caption: -1,
  /** How far the act has gone (0–1, 2 decimals), for the chapter strip. */
  local: 0,
})

/** Frame-rate independent exponential smoothing towards `target`. */
export function damp(current: number, target: number, lambda: number, dt: number): number {
  return target + (current - target) * Math.exp(-lambda * dt)
}
