/**
 * Act II — The Starting Grid, at Spa-Francorchamps. Tunables kept apart from the scene code.
 *
 * Coordinates are those of the extracted zone (`scripts/extract-circuit.mjs`, zone `spa-start`):
 * metres, Y up, the race runs towards +Z (La Source ahead), the pit building is on the −X side.
 * The start gantry stands at z ≈ 0.
 */

export const CIRCUIT_URL = '/assets/circuit/spa-start.glb'

export interface GridSlot {
  readonly team: string
  /** Centre of the box's front line, measured on the painted grid of the model (x, z). */
  readonly bar: readonly [number, number]
  /** Track height under the parked car's origin, measured on the model's asphalt. */
  readonly ground: number
}

export const GRID = {
  /**
   * The eight front positions, P1 first. Boxes alternate left and right of the track, 16 m
   * apart in each column. Two cars per team, as in a race; the Ferrari model (wheelbase above
   * the 2026 limit, see docs/asset-inventory.md) is kept away from close-ups.
   */
  slots: [
    { team: 'mercedes', bar: [-4.76, -23.13], ground: -0.403 },
    { team: 'red-bull', bar: [2.05, -31.66], ground: -0.558 },
    { team: 'ferrari', bar: [-5.65, -39.1], ground: -0.705 },
    { team: 'audi', bar: [1.12, -47.53], ground: -0.871 },
    { team: 'red-bull', bar: [-6.43, -55.03], ground: -1.006 },
    { team: 'mercedes', bar: [0.26, -63.64], ground: -1.183 },
    { team: 'audi', bar: [-7.34, -71.03], ground: -1.326 },
    { team: 'ferrari', bar: [-0.73, -79.36], ground: -1.503 },
  ] satisfies readonly GridSlot[],
  /** Direction of the boxes relative to +Z (rad): the straight bends slightly towards +X. */
  heading: 0.056,
  /** The straight climbs towards La Source: metres up per metre forward. */
  gradient: 0.0195,
  /** Distance from the box's front line back to the car's origin (front axle just behind the line). */
  setback: 1.9,
  /** Start gantry: centre of the light cluster, facing the grid (−Z). */
  gantry: { x: 0.02, y: 5.5, z: -0.42 },
  /**
   * Launch after the lights go out: acceleration (m/s²), reaction time spread (s), how long the
   * act follows it (s), and the distance after which a car has left the shot (m).
   */
  launch: { acceleration: 13, reaction: [0.18, 0.32] as const, duration: 4.5, gone: 110 },
  /** Dusk over the Ardennes: deep blue overhead, the last light low behind the gantry. */
  sky: { zenith: '#03060e', horizon: '#1a2440', glow: '#b86a3e', glowDirection: [-0.3, 0.06, 1] as const },
  fog: { color: '#141b2c', near: 70, far: 520 },
  /** The act opens from the black of Act I's ending. */
  fadeIn: 0.07,
} as const
