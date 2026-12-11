/**
 * Pit box layout, in metres. The car sits at the origin, nose (+Z) towards the pit lane.
 * Real garages are roughly 12–14 m wide and 15–20 m deep.
 */
export const BOX = {
  halfWidth: 7,
  back: -9,
  /** The garage opens onto the pit lane at this Z. */
  front: 7,
  height: 4.6,
  /** Height of the opening onto the pit lane. */
  openingHeight: 3.7,
  /** Horizontal LED line along the walls, in the team's accent colour. */
  ledHeight: 2.7,
  panelWidth: 1.95,
} as const

/** Tyre sets wrapped in their heating blankets, four to a column. */
export const TYRE_STACKS = [
  { x: -5.7, z: -6.6 },
  { x: -5.7, z: -5.6 },
  { x: -4.7, z: -6.6 },
] as const

/** Spare wheels lying flat, rim and tyre (model: public/assets/box/wheel.glb). */
export const WHEEL_STACKS = [
  { x: -5.7, z: -4.35, wheels: 4 },
  { x: -4.85, z: -4.2, wheels: 3 },
] as const

export const TROLLEYS = [
  { x: 6.15, z: -6.8 },
  { x: 6.15, z: -6.05 },
  { x: 6.15, z: -5.3 },
] as const

/** Engineers' desk against the back wall, under the big screens. */
export const DESK = { z: BOX.back + 0.62, width: 3.4, depth: 0.7, height: 0.74 } as const

/** Chairs under the two engineers (they sit facing the back wall). */
export const CHAIRS = [
  { x: -0.78, z: DESK.z + 0.7 },
  { x: 0.82, z: DESK.z + 0.7 },
] as const

export type ScreenKind = 'traces' | 'timing' | 'tyres'

export interface ScreenSpot {
  readonly kind: ScreenKind
  readonly x: number
  readonly y: number
  readonly z: number
  readonly width: number
  readonly height: number
  /** Rotation around Y: 0 faces +Z (towards the pit lane). */
  readonly facing: number
}

const wall = (kind: ScreenKind, x: number): ScreenSpot => ({ kind, x, y: 2.05, z: BOX.back + 0.12, width: 1.7, height: 0.96, facing: 0 })
const desk = (kind: ScreenKind, x: number): ScreenSpot => ({ kind, x, y: DESK.height + 0.24, z: DESK.z - 0.16, width: 0.6, height: 0.34, facing: 0 })
const hanging = (kind: ScreenKind, x: number): ScreenSpot => ({ kind, x, y: 3.2, z: BOX.front - 1.6, width: 1.1, height: 0.62, facing: Math.PI })

export const SCREENS: readonly ScreenSpot[] = [
  wall('traces', -2.3),
  wall('timing', 0),
  wall('tyres', 2.3),
  desk('timing', -1.15),
  desk('traces', -0.45),
  desk('tyres', 0.45),
  desk('traces', 1.15),
  // TVs hung from the rails near the door, facing into the garage.
  hanging('timing', -2.2),
  hanging('traces', 2.2),
]

/** Lower cabinets along the side walls: [z start, z end] on each side. */
export const CABINET_SIZE = {
  /** From the wall to the middle of a cabinet. */
  offset: 0.36,
  depth: 0.58,
  /** Top of the worktop. */
  height: 0.95,
} as const

export const CABINETS = [
  { side: -1, from: -3.6, to: 5.2 },
  { side: 1, from: -4.4, to: 4.6 },
] as const

/** LED inspection lamp lying on the floor by the front-left wheel, where a mechanic is working. */
export const WORK_LAMP = { position: [-1.12, 0.05, 2.12] as const, light: [-1.18, 0.42, 1.95] as const } as const

/** Cooling blower beside the car, its duct plugged into the left sidepod. */
export const BLOWER = { x: -2.8, z: -0.4, inlet: [-0.6, 0.58, 0.5] as const } as const

/** Wheel guns hang above each wheel on their air lines. */
export const WHEEL_GUNS = [
  { x: 1.9, z: 1.6 },
  { x: -1.9, z: 1.6 },
  { x: 1.9, z: -1.8 },
  { x: -1.9, z: -1.8 },
] as const
