/**
 * A short stretch of race, simulated once, deterministically, then played back.
 *
 * Each car runs along the racing line (`u`, metres from the start gantry, not wrapped) with a
 * lateral offset (`d`, metres to the left) and a speed (`v`, m/s). The physics are those of the
 * speed model (track.ts) with a few race effects: standing starts, the 2026 power unit (the
 * electric motor tapers off at high speed, later in Overtake Mode), the tow behind another car,
 * and cars never driving through each other. The story — who attacks where, who lifts — is
 * scripted along the lap with keys, and the physics make it move like a race.
 */
import { LAP, newPose, poseAt, RACE_PACE, roomAt, speedAt, speedProfile, type SpeedProfile } from './track'

/** A value scripted along the lap: [distance u, value] keys, eased in between. */
export type Keys = readonly (readonly [number, number])[]

/** Smoothstep between the keys around `u`; the first and last values hold beyond the ends. */
export function keyed(keys: Keys | undefined, u: number, fallback: number): number {
  if (!keys || keys.length === 0) return fallback
  const first = keys[0]!
  if (u <= first[0]) return first[1]
  for (let i = 1; i < keys.length; i++) {
    const [b, vb] = keys[i]!
    if (u < b) {
      const [a, va] = keys[i - 1]!
      const f = (u - a) / (b - a)
      return va + (vb - va) * f * f * (3 - 2 * f)
    }
  }
  return keys[keys.length - 1]![1]
}

export interface CarPlan {
  readonly team: string
  /** Where the car is at the start of the stretch: distance, lateral offset, speed (m/s). */
  readonly u: number
  readonly d: number
  readonly v: number
  /** Standing start: seconds after the lights go out before the car moves. */
  readonly reaction?: number
  /** Lateral offset along the lap (keys on u); default: stays at `d`. */
  readonly lateral?: Keys
  /** How hard the driver pushes in corners: 1 is race pace (keys on u). */
  readonly pace?: Keys
  /** Overtake Mode: 0 off, 1 on (keys on u). */
  readonly overtake?: Keys
  /**
   * Share of the electric motor's power turned to recharging the battery at full throttle,
   * 0–1 (keys on u): the car is slower, and its rear lights flash.
   */
  readonly harvest?: Keys
}

export interface Scenario {
  readonly cars: readonly CarPlan[]
  /** Seconds simulated. */
  readonly duration: number
}

/** The cars' sizes, for keeping them apart: a 2026 car is 1.9 m wide (docs/01-research.md). */
export const CAR = { width: 1.9, length: 5.4 } as const

const RATE = 60
const DT = 1 / RATE
const G = 9.81

/**
 * The 2026 power unit, per kilogram of car: about 400 kW from the V6 and 350 kW from the MGU-K
 * for a car of about 850 kg with fuel. The MGU-K's output tapers off at high speed; Overtake
 * Mode keeps it at full power for longer. Taper speeds simplified from the published figures
 * (docs/01-research.md).
 */
const POWER = { engine: 470, electric: 412, taper: [290, 345], overtakeTaper: [337, 355] } as const

function power(v: number, overtake: number, harvest: number): number {
  const kmh = v * 3.6
  const taper = (from: number, to: number) => Math.min(Math.max((to - kmh) / (to - from), 0), 1)
  const normal = taper(POWER.taper[0], POWER.taper[1])
  const boosted = taper(POWER.overtakeTaper[0], POWER.overtakeTaper[1])
  return POWER.engine + POWER.electric * (normal + (boosted - normal) * overtake) * (1 - harvest)
}

/** Corners and braking only: how fast the line allows at each point, power aside. */
const LIMIT: SpeedProfile = speedProfile({ ...RACE_PACE, power: 1e9, traction: 1e9, topSpeed: 110 })

/** Distance behind which the tow is felt, metres; drag saved right behind a car. */
const TOW = { reach: 45, saving: 0.15 }

/** Following gap kept at speed v (m/s): nose to nose, metres. */
const followGap = (v: number) => CAR.length + 1.2 + 0.1 * v

export interface Recording {
  readonly frames: number
  readonly rate: number
  readonly u: readonly Float64Array[]
  readonly d: readonly Float32Array[]
  readonly v: readonly Float32Array[]
  /** Overtake Mode level, 0–1. */
  readonly overtake: readonly Float32Array[]
  /** The driver lifts or brakes. */
  readonly slowing: readonly Uint8Array[]
  /** The battery recharges, lifting or at full throttle: the 2026 rear lights flash. */
  readonly recharging: readonly Uint8Array[]
}

export function simulate(scenario: Scenario): Recording {
  const frames = Math.ceil(scenario.duration * RATE) + 1
  const count = scenario.cars.length
  const rec = {
    frames,
    rate: RATE,
    u: scenario.cars.map(() => new Float64Array(frames)),
    d: scenario.cars.map(() => new Float32Array(frames)),
    v: scenario.cars.map(() => new Float32Array(frames)),
    overtake: scenario.cars.map(() => new Float32Array(frames)),
    slowing: scenario.cars.map(() => new Uint8Array(frames)),
    recharging: scenario.cars.map(() => new Uint8Array(frames)),
  }
  const state = scenario.cars.map((c) => ({ u: c.u, d: c.d, v: c.v }))
  const pose = newPose()
  const order = Array.from({ length: count }, (_, i) => i)
  /** The driver lifted or braked on this frame (not the climb slowing the car). */
  const lifting = new Uint8Array(count)

  for (let f = 0; f < frames; f++) {
    const t = f * DT
    if (f > 0) {
      // Leader first: a follower reacts to where the car ahead already is.
      order.sort((a, b) => state[b]!.u - state[a]!.u)
      for (const i of order) {
        const plan = scenario.cars[i]!
        const car = state[i]!
        if (plan.reaction !== undefined && t < plan.reaction) continue

        // Nearest car ahead in the same lane (lateral overlap) and the tow it gives.
        let ahead = -1
        let gapAhead = Infinity
        for (let j = 0; j < count; j++) {
          if (j === i) continue
          const gap = state[j]!.u - car.u
          if (gap > 0 && gap < gapAhead && Math.abs(state[j]!.d - car.d) < CAR.width + 0.15) {
            gapAhead = gap
            ahead = j
          }
        }
        const tow = ahead >= 0 && Math.abs(state[ahead]!.d - car.d) < 1.6 ? Math.max(0, 1 - gapAhead / TOW.reach) : 0

        const overtake = keyed(plan.overtake, car.u, 0)
        poseAt(car.u, car.d, pose)
        const grade = -Math.tan(pose.pitch)
        const drive = Math.min(RACE_PACE.traction, power(car.v, overtake, keyed(plan.harvest, car.u, 0)) / Math.max(car.v, 1))
        const drag = RACE_PACE.drag * (1 - TOW.saving * tow) * car.v * car.v
        const free = car.v + (drive - drag - G * grade) * DT
        // Corners and braking zones, at the driver's pace.
        let v = Math.min(free, speedAt(LIMIT, car.u) * keyed(plan.pace, car.u, 1))
        // Never into the gearbox of the car ahead: lift to keep a gap that grows with speed.
        if (ahead >= 0) {
          const other = state[ahead]!
          const room = gapAhead - followGap(car.v)
          if (room < 0) v = Math.min(v, Math.max(other.v + room * 1.5, 0))
        }
        // Braking is bounded too: a car cannot stop dead (a little more in an emergency).
        const maxBrake = (RACE_PACE.brake + RACE_PACE.brakeAero * car.v * car.v) * (ahead >= 0 ? 1.6 : 1) + 4
        v = Math.max(v, car.v - maxBrake * DT, 0)
        car.u += ((car.v + v) / 2) * DT
        car.v = v
        lifting[i] = v < free - 0.01 ? 1 : 0
        if (ahead >= 0) car.u = Math.min(car.u, state[ahead]!.u - CAR.length)

        // Lateral: the script, inside the track's edges, and never across a car alongside.
        const room = roomAt(car.u)
        const margin = CAR.width / 2 + 0.2
        let d = Math.min(Math.max(keyed(plan.lateral, car.u, plan.d), -(room.right - margin)), room.left - margin)
        for (let j = 0; j < count; j++) {
          const other = state[j]!
          // Only a car truly alongside, wheel to wheel, closes the door.
          if (j === i || Math.abs(other.u - car.u) >= CAR.length + 0.3) continue
          const side = Math.sign(car.d - other.d)
          const apart = CAR.width + 0.15
          if (side > 0) d = Math.max(d, other.d + apart)
          else if (side < 0) d = Math.min(d, other.d - apart)
        }
        car.d = Math.min(Math.max(d, -(room.right - margin)), room.left - margin)
      }
    }
    for (let i = 0; i < count; i++) {
      const car = state[i]!
      rec.u[i]![f] = car.u
      rec.d[i]![f] = car.d
      rec.v[i]![f] = car.v
      rec.overtake[i]![f] = keyed(scenario.cars[i]!.overtake, car.u, 0)
      rec.slowing[i]![f] = lifting[i]!
      rec.recharging[i]![f] = lifting[i]! || keyed(scenario.cars[i]!.harvest, car.u, 0) > 0.25 ? 1 : 0
    }
  }
  return rec
}

/** A car at a moment of the recording. */
export interface CarSample {
  u: number
  d: number
  v: number
  overtake: number
  slowing: boolean
  recharging: boolean
}

export const newSample = (): CarSample => ({ u: 0, d: 0, v: 0, overtake: 0, slowing: false, recharging: false })

/** Samples car `i` at time `t` (seconds from the start of the stretch, clamped). */
export function sampleCar(rec: Recording, i: number, t: number, out: CarSample): CarSample {
  const x = Math.min(Math.max(t * rec.rate, 0), rec.frames - 1)
  const a = Math.floor(x)
  const b = Math.min(a + 1, rec.frames - 1)
  const f = x - a
  out.u = rec.u[i]![a]! + (rec.u[i]![b]! - rec.u[i]![a]!) * f
  out.d = rec.d[i]![a]! + (rec.d[i]![b]! - rec.d[i]![a]!) * f
  out.v = rec.v[i]![a]! + (rec.v[i]![b]! - rec.v[i]![a]!) * f
  out.overtake = rec.overtake[i]![a]! + (rec.overtake[i]![b]! - rec.overtake[i]![a]!) * f
  out.slowing = rec.slowing[i]![a]! === 1
  out.recharging = rec.recharging[i]![a]! === 1
  return out
}

/**
 * Time gap from `leader` to `follower` at time `t`: how much later the follower passes the point
 * where the leader is. Negative when the follower is in fact ahead.
 */
export function timeGap(rec: Recording, leader: number, follower: number, t: number): number {
  const frame = Math.min(Math.max(Math.round(t * rec.rate), 0), rec.frames - 1)
  const target = rec.u[leader]![frame]!
  const u = rec.u[follower]!
  if (u[frame]! > target) return -timeGap(rec, follower, leader, t)
  for (let f = frame; f < rec.frames; f++) if (u[f]! >= target) return (f - frame) / rec.rate
  // Not reached within the recording: finish at the follower's last speed.
  const last = rec.frames - 1
  return (last - frame) / rec.rate + (target - u[last]!) / Math.max(rec.v[follower]![last]!, 1)
}

const RACE = speedProfile(RACE_PACE)

/** Speed of a car on a flying lap at race pace, m/s: for cars that start a stretch at speed. */
export const raceSpeedAt = (u: number): number => speedAt(RACE, u)

/** Lap distance wrapped to [0, LAP). */
export const wrapLap = (u: number): number => ((u % LAP) + LAP) % LAP
