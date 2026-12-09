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

export const TYRE_STACKS = [
  { x: -5.7, z: -6.6, blanket: true },
  { x: -5.7, z: -5.6, blanket: true },
  { x: -4.7, z: -6.6, blanket: true },
  { x: -5.7, z: -4.4, blanket: false },
] as const

export const TROLLEYS = [
  { x: 6.15, z: -6.8 },
  { x: 6.15, z: -6.05 },
  { x: 6.15, z: -5.3 },
] as const

export const SCREENS = [
  { x: -2.3, y: 2.05, z: BOX.back + 0.12, width: 1.7, height: 0.96 },
  { x: 0, y: 2.05, z: BOX.back + 0.12, width: 1.7, height: 0.96 },
  { x: 2.3, y: 2.05, z: BOX.back + 0.12, width: 1.7, height: 0.96 },
] as const

/** Wheel guns hang above each wheel on their air lines. */
export const WHEEL_GUNS = [
  { x: 1.9, z: 1.6 },
  { x: -1.9, z: 1.6 },
  { x: 1.9, z: -1.8 },
  { x: -1.9, z: -1.8 },
] as const
