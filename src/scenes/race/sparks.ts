import { Matrix4, Vector3 } from 'three'
import { createRandom, type Random } from '../../audio/random'
import { verticalCurvatureAt } from './track'

/**
 * Sparks from under the cars: the titanium skid blocks of the plank scrape the asphalt when the
 * car is pressed down, at the bottom of Eau Rouge before the climb up the Raidillon, and now and
 * then over a bump at full speed. Each spark leaves the floor at most of the car's speed, bounces
 * off the ground and dies within a third of a second; it is drawn as a short streak, the way a
 * camera following the car would blur it.
 *
 * Simulated in race time: the sparks freeze when the race pauses.
 */

const G = 9.81
/** Vertical load (in g, on top of gravity) at which the plank starts to touch, and where it is fully on the ground. */
const LOAD_START = 0.8
const LOAD_FULL = 1.8
/** Sparks per second from one car at full load, on average over the bursts. */
const RATE = 1300
/** The plank hits in bursts, over the bumps: one stretch of BURST metres sparks or not. */
const BURST = 5
const BURST_QUIET = 0.35
/** Bumps: one stretch in BUMP_EVERY metres scrapes at full speed, the same for every car. */
const BUMP_EVERY = 9
const BUMP_SHARE = 0.06
const BUMP_RATE = 260
const BUMP_SPEED = { from: 70, to: 85 }
/** Skid blocks under the floor, car space (m): along the plank, mostly behind the middle. */
const SKIDS: readonly (readonly [number, number])[] = [
  [0.5, 0.15],
  [-0.5, 0.35],
  [-1.35, 0.5],
]
/** How long a streak is, in seconds of motion relative to the car (a camera's shutter). */
export const STREAK = 0.03

export interface Spark {
  /** Position and velocity, world. */
  readonly position: Vector3
  readonly velocity: Vector3
  /** Velocity of the car that threw it, frozen at birth: the streak is drawn relative to it. */
  readonly carVelocity: Vector3
  /** The ground the spark bounces on: a point and its up direction. */
  readonly ground: Vector3
  readonly up: Vector3
  age: number
  life: number
}

export interface SparkPool {
  readonly sparks: Spark[]
  /** Number of live sparks: sparks[0, count). */
  count: number
  readonly capacity: number
  /** Sparks owed to each car, carried between frames. */
  readonly owed: number[]
  readonly random: Random
}

export function createSparkPool(capacity = 1200, seed = 1): SparkPool {
  const sparks = Array.from({ length: capacity }, () => ({
    position: new Vector3(),
    velocity: new Vector3(),
    carVelocity: new Vector3(),
    ground: new Vector3(),
    up: new Vector3(),
    age: 0,
    life: 0,
  }))
  return { sparks, count: 0, capacity, owed: [], random: createRandom(seed) }
}

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1)
  return t * t * (3 - 2 * t)
}

/** Fixed pseudo-random value in [0, 1) for a stretch of track. */
function stretchNoise(index: number): number {
  let h = Math.imul(index ^ 0x9e3779b9, 0x85ebca6b)
  h ^= h >>> 13
  h = Math.imul(h, 0xc2b2ae35)
  h ^= h >>> 16
  return (h >>> 0) / 4294967296
}

/** Sparks per second thrown by a car at distance `u` and speed `v` (m/s). */
export function sparkRate(u: number, v: number): number {
  const load = (v * v * verticalCurvatureAt(u)) / G
  const burst = Math.max(0, stretchNoise(Math.floor(u / BURST) + 7919) - BURST_QUIET) / (1 - BURST_QUIET)
  const pressed = smoothstep(LOAD_START, LOAD_FULL, load) * RATE * 2 * burst
  const bump = stretchNoise(Math.floor(u / BUMP_EVERY)) < BUMP_SHARE ? 1 : 0
  return pressed + bump * smoothstep(BUMP_SPEED.from, BUMP_SPEED.to, v) * BUMP_RATE
}

const skid = new Vector3()
const forward = new Vector3()

/**
 * Throws the sparks of car `car` for `dt` seconds of race. `matrix` places the car (its origin on
 * the ground, +Z forward, Y up); `v` is its speed, m/s.
 */
export function emitSparks(pool: SparkPool, car: number, matrix: Matrix4, u: number, v: number, dt: number): void {
  const rate = sparkRate(u, v)
  if (rate <= 0 || dt <= 0) {
    pool.owed[car] = 0
    return
  }
  let owed = (pool.owed[car] ?? 0) + rate * dt
  const e = matrix.elements
  forward.set(e[8]!, e[9]!, e[10]!).normalize()
  const random = pool.random
  while (owed >= 1 && pool.count < pool.capacity) {
    owed -= 1
    const s = pool.sparks[pool.count++]!
    // Which skid block: by weight.
    let pick = random()
    let block = SKIDS[SKIDS.length - 1]!
    for (const b of SKIDS) {
      if (pick < b[1]) {
        block = b
        break
      }
      pick -= b[1]
    }
    skid.set((random() - 0.5) * 0.5, 0.03, block[0] + (random() - 0.5) * 0.4)
    s.position.copy(skid).applyMatrix4(matrix)
    // Ground under the car, tilted with it.
    s.ground.setFromMatrixPosition(matrix)
    s.up.set(e[4]!, e[5]!, e[6]!).normalize()
    s.carVelocity.copy(forward).multiplyScalar(v)
    // Torn off the asphalt: most of the car's speed, a kick sideways and up off the ground.
    const keep = 0.6 + 0.3 * random()
    const side = (random() - 0.5) * 6
    const lift = 0.6 + 5 * random() * random()
    s.velocity
      .copy(s.carVelocity)
      .multiplyScalar(keep)
      .addScaledVector(s.up, lift)
      .add(skid.set(e[0]!, e[1]!, e[2]!).normalize().multiplyScalar(side))
    s.age = random() * dt
    s.life = 0.12 + 0.25 * random()
  }
  pool.owed[car] = Math.min(owed, 1)
}

const offset = new Vector3()

/** Moves the sparks on by `dt` seconds of race; the dead ones leave the pool. */
export function stepSparks(pool: SparkPool, dt: number): void {
  if (dt <= 0) return
  const drag = Math.exp(-3 * dt)
  for (let i = 0; i < pool.count; ) {
    const s = pool.sparks[i]!
    s.age += dt
    if (s.age >= s.life) {
      // Swap with the last live spark: the live ones stay packed at the front.
      const last = pool.count - 1
      pool.sparks[i] = pool.sparks[last]!
      pool.sparks[last] = s
      pool.count = last
      continue
    }
    s.velocity.multiplyScalar(drag)
    s.velocity.y -= G * dt
    s.position.addScaledVector(s.velocity, dt)
    // Bounce: what went below the ground comes back up, with a third of its speed.
    const below = offset.copy(s.position).sub(s.ground).dot(s.up)
    if (below < 0) {
      s.position.addScaledVector(s.up, -below)
      const into = s.velocity.dot(s.up)
      if (into < 0) s.velocity.addScaledVector(s.up, -1.35 * into)
    }
    i++
  }
}

/** Heat of a spark, 1 when it leaves the floor, 0 when it dies. */
export const heatOf = (s: Spark): number => 1 - s.age / s.life

/** The tail of a spark's streak: behind it, by its motion relative to its car. */
export function tailOf(s: Spark, out: Vector3): Vector3 {
  return out.copy(s.velocity).sub(s.carVelocity).multiplyScalar(-STREAK).add(s.position)
}
