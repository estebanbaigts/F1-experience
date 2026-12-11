/**
 * How a 2026 power unit behaves, as numbers: engine speed through the gears, and what distance
 * does to the sound. Pure functions, tested without a browser. The sound itself is a recording
 * (samples.ts).
 *
 * Sound design choices, not measurements: the shift points and the gear speeds aim at a
 * believable turbo V6 (docs/01-research.md).
 */
export const ENGINE = {
  /** Idle on the grid, before the start procedure. */
  idle: 4200,
  /** Revs held against the clutch while the lights come on. */
  hold: 10400,
  /** Upshift point. */
  shift: 11800,
  /** Below this, the next gear down is taken as soon as it fits under the shift point. */
  floor: 8600,
} as const

/** Speed in each of the eight gears at the shift point, km/h. */
export const GEAR_TOP = [85, 120, 155, 190, 225, 262, 300, 345] as const

export interface Gearbox {
  gear: number
  rpm: number
}

export const newGearbox = (): Gearbox => ({ gear: 0, rpm: ENGINE.idle })

export type Shift = 'up' | 'down' | null

/** Engine speed in `gear` at `kmh`. */
const revsIn = (gear: number, kmh: number) => (ENGINE.shift * kmh) / GEAR_TOP[gear]!

/**
 * Moves the gearbox to speed `v` (m/s). `minRpm` is the engine speed the clutch holds in first
 * gear (idle, or launch revs). Returns the gear change made, if any.
 */
export function stepGearbox(box: Gearbox, v: number, minRpm: number): Shift {
  const kmh = Math.max(v, 0) * 3.6
  let shift: Shift = null
  while (box.gear < GEAR_TOP.length - 1 && revsIn(box.gear, kmh) >= ENGINE.shift) {
    box.gear++
    shift = 'up'
  }
  while (box.gear > 0 && revsIn(box.gear, kmh) < ENGINE.floor && revsIn(box.gear - 1, kmh) < ENGINE.shift * 0.97) {
    box.gear--
    shift = 'down'
  }
  const geared = revsIn(box.gear, kmh)
  box.rpm = box.gear === 0 ? Math.max(geared, minRpm) : geared
  return shift
}

/** Level of a source `distance` metres away, relative to `reference` metres (inverse distance). */
export const distanceGain = (distance: number, reference: number): number => Math.min(1, reference / Math.max(distance, 0.01))

/** Air and ground absorb the highs of a distant car: lowpass cutoff, Hz. */
export const airCutoff = (distance: number): number => Math.min(Math.max(18000 / (1 + distance / 35), 600), 18000)

const SPEED_OF_SOUND = 343

/**
 * Pitch factor of a source moving away at `radial` m/s (negative when it comes closer). Clamped:
 * a camera cut is not a supersonic jump.
 */
export const doppler = (radial: number): number => SPEED_OF_SOUND / (SPEED_OF_SOUND + Math.min(Math.max(radial, -120), 120))

/**
 * The exhaust points backwards: heard from behind a car (`behind` = 1) the engine is louder and
 * brighter than from the front (−1).
 */
export const exhaustGain = (behind: number): number => 0.6 + 0.4 * ((behind + 1) / 2)

/**
 * Throttle opening from the car's acceleration (m/s², race time) and whether it is held back by a
 * corner or the car ahead: flat out, partial, or lifted and braking.
 */
export function throttleOf(acceleration: number, slowing: boolean): number {
  if (acceleration < -4) return 0
  return slowing ? 0.4 : 1
}

/**
 * Revs held by the clutch in first gear as a car leaves a standing start: from launch revs at
 * rest, they sag as the clutch bites, until the gear takes over.
 */
export const launchRevs = (v: number): number => ENGINE.hold - (ENGINE.hold - 7600) * Math.min(Math.max(v / 16, 0), 1)

/**
 * Revs of car `index` waiting on the grid at `time` (s): idling with a blip now and then, or,
 * once the lights come on, held near launch revs and bouncing on the launch limiter.
 */
export function gridRevs(time: number, index: number, lightsOn: boolean): number {
  if (lightsOn) return ENGINE.hold + 320 * Math.sin(time * 2 * Math.PI * (5.5 + index * 0.37) + index)
  // Each driver blips the throttle at his own rhythm, about every three seconds.
  const period = 2.6 + (index % 3) * 0.7
  const phase = (time + index * 1.37) % period
  const blip = phase < 0.35 ? Math.sin((phase / 0.35) * Math.PI) : 0
  return ENGINE.idle + (4200 + 900 * (index % 2)) * blip
}
