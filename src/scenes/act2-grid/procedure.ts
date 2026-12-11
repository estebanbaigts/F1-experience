import { switchOnLights } from '../../director/startSequence'

/**
 * Where Act II's camera is along its path (0–1), and what the visitor can do from the grid.
 * The path: a flyover of the grid on its own, then the view from behind the pole sitter while
 * the lights come on and go out.
 */
export const GRID_VIEW = {
  /** Seconds the flyover takes on its own, down to the view of the gantry. */
  flyover: 26,
  /** Path position of the view of the gantry, where the camera waits for the lights. */
  lights: 0.66,
  /** Path position once all five lights are on. */
  armed: 0.8,
  /**
   * Seconds between lights out and the race taking over (Act III picks up at this time): just
   * long enough to see the gantry go dark and hear it. The cars launch in the race, once.
   */
  hold: 0.3,
  /** Fade in from Act I's black, seconds. */
  fadeIn: 1.6,
} as const

export const gridView = { local: 0, started: false }

/** The visitor asks for the start lights: the first one waits for the camera to reach the gantry. */
export function askForLights(): void {
  switchOnLights(gridView.local < GRID_VIEW.lights - 0.06 ? 2.4 : 0.6)
}
