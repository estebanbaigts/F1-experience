import type { Random } from '../../lib/random'
import { GRID } from '../act2-grid/config'
import { placeCar } from '../act2-grid/grid'
import { ZONES } from '../circuit/zones'
import { raceDrawStore, type RaceDraw } from './draw'
import { timedCaptions, type RaceAct, type RaceCaption } from './raceAct'
import { keepRecording } from './recordings'
import type { FollowShot, RaceShot, Rig } from './raceCamera'
import { simulate, type CarPlan, type Keys, type OvertakeZone, type Recording, type Scenario } from './sim'
import { LAP, locateOnLine } from './track'

/**
 * The race of the film: one lap of Spa-Francorchamps from the standing start to the chequered
 * flag, in one take. The grid and the cars' form come from the draw (draw.ts); the race itself
 * is simulated (sim.ts), then filmed by an automatic director who follows the visitor's car
 * around the whole lap, corner after corner.
 */

/** Index of the race in the film (ACTS). */
export const RACE_ACT = 2

/** Where each grid slot is on the racing line: distance before the gantry (negative) and offset. */
export const GRID_START = GRID.slots.map((slot) => {
  const { position } = placeCar(slot)
  const { u, d } = locateOnLine(position[0], position[2])
  return { u: u > LAP / 2 ? u - LAP : u, d }
})

/**
 * The corners of the lap on the racing line (metres from the gantry), found as the minima of the
 * speed model, Eau Rouge as its deepest compression. The caption names the corner as the
 * visitor's car reaches it.
 */
export const CORNERS: readonly { readonly u: number; readonly name: string }[] = [
  { u: 247, name: 'La Source' },
  { u: 952, name: 'Eau Rouge' },
  { u: 1180, name: 'Raidillon' },
  { u: 1750, name: 'Kemmel' },
  { u: 2277, name: 'Les Combes' },
  { u: 2900, name: 'Rivage' },
  { u: 3664, name: 'Pouhon' },
  { u: 4400, name: 'Fagnes' },
  { u: 4788, name: 'Stavelot' },
  { u: 6000, name: 'Blanchimont' },
  { u: 6600, name: 'Bus Stop' },
  { u: LAP, name: 'Arrivée' },
]

/**
 * Overtake Mode, where a car can be within a second of another at the end of a fast section:
 * measured at the top of the Raidillon for the Kemmel straight, after Stavelot for the run to
 * the Bus Stop, and out of the Bus Stop for the line. Placement is a choice (the 2026 rules
 * leave detection points to each circuit).
 */
export const OVERTAKE_ZONES: readonly OvertakeZone[] = [
  { detect: 1250, from: 1350, to: 2180 },
  { detect: 5250, from: 5350, to: 6500 },
  { detect: 6700, from: 6750, to: LAP + 60 },
]

/** Seconds simulated: the slowest car of the field is well past the line by then. */
const SIMULATED = 150
/** Seconds the race goes on once the visitor's car has crossed the line. */
const AFTER_LINE = 6
/** Seconds of the start shown from the grid before the race takes over (act2-grid/procedure.ts). */
export const FROM_GRID = 2
/** Light at the start of the race; the sun is already low over the Ardennes. */
const DUSK = 0.15

const between = (random: Random, min: number, max: number) => min + (max - min) * random()

/** The car's plan for the lap: off the grid in two files, then racing; slowing down after the flag. */
function planCar(draw: RaceDraw, i: number, random: Random): CarPlan {
  const car = draw.grid[i]!
  const start = GRID_START[i]!
  const side = Math.sign(start.d) || car.lean
  // The pack keeps two files to La Source (never three abreast), then funnels onto the line on
  // the way down the hill.
  const file = side * between(random, 2.1, 2.6)
  const lateral: Keys = [
    [start.u, start.d],
    [90 + 12 * i, file],
    [200 + 8 * i, file * 0.6],
    [330 + 30 * i, file * 0.35],
    [460 + 30 * i, 0],
  ]
  return {
    team: car.team,
    u: start.u,
    d: start.d,
    v: 0,
    reaction: car.reaction,
    power: car.power,
    lateral,
    pace: [
      [0, car.pace],
      [LAP + 40, car.pace],
      [LAP + 220, 0.5],
    ],
  }
}

export function lapScenario(draw: RaceDraw): Scenario {
  const random = draw.random(1)
  return { duration: SIMULATED, overtakeZones: OVERTAKE_ZONES, cars: draw.grid.map((_, i) => planCar(draw, i, random)) }
}

/** Seconds at which car `i` first reaches distance `u`, or Infinity. */
export function timeAt(rec: Recording, i: number, u: number): number {
  const track = rec.u[i]!
  for (let f = 0; f < rec.frames; f++) if (track[f]! >= u) return f / rec.rate
  return Number.POSITIVE_INFINITY
}

// ---------------------------------------------------------------------------------------------
// The director: a shot for each part of the lap, cut as the visitor's car gets there.

const follow = (car: number, rig: Rig, extra: Partial<FollowShot> = {}): FollowShot => ({ kind: 'follow', at: 0, car, rig, fov: 34, ...extra })

/** Behind the car, low: the wake, the car ahead if there is one. */
const behind = (car: number): RaceShot =>
  follow(car, { along: -9, side: 0, height: 1.7, lookAlong: 14, lookSide: 0, lookHeight: 0.9 }, { latch: 0.8, fov: 36, shake: 0.025 })
/** Camera car ahead, looking back at the car. */
const ahead = (car: number): RaceShot =>
  follow(car, { along: 15, side: -0.8, height: 1, lookAlong: -6, lookSide: -0.4, lookHeight: 0.5 }, { to: { along: 11 }, latch: 0, fov: 26, shake: 0.02 })
/** Helicopter behind and above. */
const helicopter = (car: number): RaceShot =>
  follow(car, { along: -40, side: 4, height: 16, lookAlong: 45, lookSide: 0, lookHeight: 0 }, { to: { along: -28, height: 12 }, latch: 0.2, fov: 34 })
const onboard = (car: number): RaceShot => ({ kind: 'onboard', at: 0, car, fov: 56, shake: 0.006 })
/** A camera by the track at `u`, `side` metres from the line, zoomed to keep the car framed. */
const trackside = (car: number, u: number, side: number, height: number, zoom = 3.2): RaceShot => ({
  kind: 'fixed',
  at: 0,
  car,
  spot: { u, side, height },
  look: { along: 0, side: 0, height: 0.55 },
  fov: 20,
  zoom,
})

/** Where each shot starts (the visitor's car at `u`), and the shots it may be: one is drawn. */
const BEATS: readonly { readonly u: number; readonly shots: readonly ((car: number) => RaceShot)[] }[] = [
  // The wall of cars charging at a low camera on the straight, or the camera car ahead of the car.
  {
    u: Number.NEGATIVE_INFINITY,
    shots: [
      (car) => ({ kind: 'fixed', at: 0, car, spot: { u: 70, side: -7.5, height: 0.55 }, look: { along: -6, side: 3, height: 0.8 }, fov: 16, fovTo: 24 }),
      (car) => follow(car, { along: 16, side: -1.2, height: 1.3, lookAlong: -4, lookSide: -1, lookHeight: 0.5 }, { to: { along: 12 }, latch: 0, fov: 30, shake: 0.02 }),
    ],
  },
  // High above the outside of La Source: the pack funnels into the hairpin.
  { u: 140, shots: [(car) => ({ kind: 'fixed', at: 0, car, spot: { u: 252, side: 42, height: 24 }, look: { along: -12, side: 2, height: 0 }, fov: 34, fovTo: 30 })] },
  { u: 290, shots: [behind] },
  { u: 560, shots: [onboard, helicopter] },
  // Eau Rouge: tracking alongside through the compression, or from the bottom of the dip.
  {
    u: 820,
    shots: [
      (car) => follow(car, { along: -4, side: -6.5, height: 1.4, lookAlong: -3, lookSide: 0, lookHeight: 0.5 }, { to: { along: 0 }, latch: 0, fov: 44, shake: 0.02 }),
      (car) => trackside(car, 985, -10, 1.4, 4),
    ],
  },
  // Up the wall of the Raidillon, from behind.
  { u: 1010, shots: [(car) => follow(car, { along: -7.5, side: 0.4, height: 1.3, lookAlong: 26, lookSide: 0, lookHeight: 2 }, { latch: 0.8, fov: 38, shake: 0.025 })] },
  // Long lens at the start of the Kemmel straight: the car comes over the hill, head on.
  { u: 1290, shots: [(car) => ({ kind: 'fixed', at: 0, car, spot: { u: 1490, side: 5.4, height: 0.8 }, look: { along: -8, side: 0, height: 0.6 }, fov: 7, fovTo: 16 })] },
  {
    u: 1520,
    shots: [
      (car) => follow(car, { along: -18, side: 14, height: 9, lookAlong: 12, lookSide: 0, lookHeight: 0 }, { to: { along: -8 }, latch: 0.3, fov: 30 }),
      onboard,
    ],
  },
  { u: 1880, shots: [ahead] },
  { u: 2140, shots: [(car) => trackside(car, 2330, 26, 14, 6)] },
  { u: 2420, shots: [onboard, behind] },
  { u: 2740, shots: [(car) => trackside(car, 2930, 14, 3.5)] },
  { u: 3040, shots: [behind, ahead] },
  // Pouhon from the helicopter: the long double left.
  { u: 3420, shots: [(car) => follow(car, { along: -30, side: 18, height: 22, lookAlong: 25, lookSide: 0, lookHeight: 0 }, { to: { along: -12 }, latch: 0.2, fov: 30 })] },
  { u: 3940, shots: [(car) => trackside(car, 4180, -14, 3), onboard] },
  { u: 4280, shots: [ahead, behind] },
  { u: 4620, shots: [(car) => trackside(car, 4800, 16, 4)] },
  { u: 4950, shots: [onboard] },
  { u: 5380, shots: [helicopter, behind] },
  { u: 5800, shots: [(car) => trackside(car, 6040, -12, 2.5)] },
  { u: 6240, shots: [behind, ahead] },
  { u: 6480, shots: [(car) => trackside(car, 6640, 30, 18, 7)] },
  // The line: a locked-off camera by the gantry, the cars cross the frame.
  {
    u: 6770,
    shots: [(car) => ({ kind: 'fixed', at: 0, car, spot: { u: LAP + 12, side: -16, height: 3.5 }, aim: { u: LAP - 2, side: 0, height: 0.6 }, fov: 26 })],
  },
  // The helicopter rises behind the car on the slowing-down run.
  { u: LAP + 30, shots: [(car) => follow(car, { along: -25, side: 6, height: 8, lookAlong: 20, lookSide: 0, lookHeight: 0 }, { to: { along: -40, height: 26 }, latch: 0.3, fov: 34 })] },
]

/** Shortest shot kept: a beat that comes sooner after the last one is left out. */
const MIN_SHOT = 1.8

/** The director's shots of the lap, following car `hero`; alternatives drawn with `random`. */
export function directLap(rec: Recording, hero: number, random: Random, duration: number): RaceShot[] {
  const shots: RaceShot[] = []
  for (const beat of BEATS) {
    const at = Number.isFinite(beat.u) ? timeAt(rec, hero, beat.u) : 0
    const last = shots[shots.length - 1]
    if (at >= duration - MIN_SHOT || (last && at < last.at + MIN_SHOT)) continue
    const pick = beat.shots[Math.floor(random() * beat.shots.length)]!
    shots.push({ ...pick(hero), at })
  }
  return shots
}

/** One caption per corner, while the visitor's car goes through it: its name, nothing more. */
export function cornerCaptions(rec: Recording, hero: number, duration: number): RaceCaption[] {
  const captions: RaceCaption[] = []
  for (const corner of CORNERS) {
    const from = timeAt(rec, hero, corner.u - 140)
    const to = Math.min(timeAt(rec, hero, corner.u + 50), duration)
    const last = captions[captions.length - 1]
    if (!Number.isFinite(from) || from >= to || (last && from <= last.to)) continue
    captions.push({ from, to, index: String(captions.length + 1).padStart(2, '0'), title: corner.name, body: '' })
  }
  return captions
}

/** Seconds held on the last image before the film ends (RaceScene). */
export const HOLD = 1.6

/** The lap of a draw, filmed around the first car of `team`; `recording` if already simulated. */
export function buildLap(draw: RaceDraw, team: string, simulated?: Recording): { race: RaceAct; recording: Recording } {
  const scenario = lapScenario(draw)
  const recording = simulated ?? simulate(scenario)
  const found = draw.grid.findIndex((c) => c.team === team)
  const hero = found >= 0 ? found : 0
  const leader = Math.min(...draw.grid.map((_, i) => timeAt(recording, i, LAP)))
  const duration = Math.min(Math.max(timeAt(recording, hero, LAP), leader) + AFTER_LINE, SIMULATED)
  const timeline = { duration, lead: 0, tail: HOLD / (duration + HOLD) }
  const race: RaceAct = {
    act: RACE_ACT,
    zones: ZONES,
    scenario: { ...scenario, duration },
    timeline,
    shots: directLap(recording, hero, draw.random(2), duration),
    captions: timedCaptions(timeline, cornerCaptions(recording, hero, duration)),
    lap: 1,
    hero,
    finish: LAP,
    dusk: DUSK,
  }
  keepRecording(race, recording)
  return { race, recording }
}

/** The last lap built: simulating takes a tenth of a second, so it is done once per draw. */
let built: { seed: number; team: string; race: RaceAct; recording: Recording } | null = null

/** The lap of this visit's draw, filmed around the visitor's team. */
export function currentLap(): RaceAct {
  const { draw, team } = raceDrawStore.get()
  if (built?.seed === draw.seed && built.team === team) return built.race
  const again = built?.seed === draw.seed ? built.recording : undefined
  const { race, recording } = buildLap(draw, team, again)
  built = { seed: draw.seed, team, race, recording }
  return race
}
