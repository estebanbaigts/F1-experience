import { GRID, type GridSlot } from './config'

export interface CarPlacement {
  readonly team: string
  readonly position: readonly [number, number, number]
  /** Yaw then pitch (Euler order YXZ): along the box, nose up the slope. */
  readonly rotation: readonly [number, number, number]
}

/** Unit vector along the grid boxes, in the ground plane (x, z). */
export function forward(): readonly [number, number] {
  return [Math.sin(GRID.heading), Math.cos(GRID.heading)]
}

/** Where a car sits in its box, and how far it has moved along the track (`travel`, metres). */
export function placeCar(slot: GridSlot, travel = 0): CarPlacement {
  const [dx, dz] = forward()
  const back = GRID.setback - travel
  const x = slot.bar[0] - dx * back
  const z = slot.bar[1] - dz * back
  // The ground is measured under the parked car; once it moves, follow the constant gradient.
  const y = slot.ground + travel * GRID.gradient * dz
  return { team: slot.team, position: [x, y, z], rotation: [-Math.atan(GRID.gradient), GRID.heading, 0] }
}

/** Distance covered `t` seconds after the lights go out, for a driver with `reaction` seconds. */
export function launchDistance(t: number, reaction: number): number {
  const moving = Math.max(t - reaction, 0)
  return 0.5 * GRID.launch.acceleration * moving * moving
}

/** Deterministic reaction time per grid position, within the configured spread. */
export function reactionTime(position: number): number {
  const [min, max] = GRID.launch.reaction
  const r = Math.abs(Math.sin(position * 12.9898 + 4.1414) * 43758.5453) % 1
  return min + (max - min) * r
}
