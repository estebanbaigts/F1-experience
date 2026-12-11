/**
 * The lap of Spa-Francorchamps, from data/spa-track.json (scripts/extract-track.mjs): the racing
 * line as a smooth closed curve, the ground under it (gradient and camber), the room to the
 * edges, and the speed a 2026 car can carry along it.
 *
 * Frame: the grid frame of the circuit assets (metres, Y up, race towards +Z at the grid).
 * Distances `u` are measured along the racing line from the start gantry, and wrap at LAP.
 */
import data from './data/spa-track.json'

interface Row {
  readonly x: number
  readonly y: number
  readonly z: number
  /** Distances from the centre line to the left and right edges. */
  readonly left: number
  readonly right: number
  readonly yLeft: number
  readonly yRight: number
  /** Racing line, measured from the centre line along its left normal. */
  readonly offset: number
}

function readRows(): Row[] {
  return data.points.map((p, i) => {
    if (p.length !== 8) throw new Error(`spa-track.json: point ${i} has ${p.length} values`)
    const [x, y, z, left, right, yLeft, yRight, offset] = p as [number, number, number, number, number, number, number, number]
    return { x, y, z, left, right, yLeft, yRight, offset }
  })
}

const ROWS = readRows()
const N = ROWS.length
const wrap = (i: number) => ((i % N) + N) % N
const row = (i: number): Row => ROWS[wrap(i)]!

/** Left normal of the centre line at a row, from its neighbours. */
function centreNormal(i: number): readonly [number, number] {
  const a = row(i - 1)
  const b = row(i + 1)
  const len = Math.hypot(b.x - a.x, b.z - a.z)
  return [(b.z - a.z) / len, -(b.x - a.x) / len]
}

/** Ground height across the track at a row, `o` metres left of the centre line (camber). */
function groundAcross(r: Row, o: number): number {
  if (o >= 0) return r.y + ((r.yLeft - r.y) * o) / Math.max(r.left - 0.5, 0.5)
  return r.y + ((r.yRight - r.y) * -o) / Math.max(r.right - 0.5, 0.5)
}

/** The racing line's points, its ground, and the room either side, per row. */
const LINE = ROWS.map((r, i) => {
  const [nx, nz] = centreNormal(i)
  return {
    x: r.x + nx * r.offset,
    z: r.z + nz * r.offset,
    y: groundAcross(r, r.offset),
    /** Camber: rise of the ground per metre to the left. */
    camber: (r.yLeft - r.yRight) / Math.max(r.left + r.right - 1, 1),
    roomLeft: r.left - r.offset,
    roomRight: r.right + r.offset,
  }
})
const point = (i: number) => LINE[wrap(i)]!

/** Distance along the racing line at each row; DISTANCE[N] is the lap. */
const DISTANCE = new Float64Array(N + 1)
for (let i = 0; i < N; i++) DISTANCE[i + 1] = DISTANCE[i]! + Math.hypot(point(i + 1).x - point(i).x, point(i + 1).z - point(i).z)

/** Length of the racing line, metres. */
export const LAP = DISTANCE[N]!
/** Length of the centre line, metres (the official lap is 7 004 m). */
export const CENTRE_LAP = data.length
/** Number of rows (one every data.step metres of centre line). */
export const ROW_COUNT = N

/** Row index and fraction (0–1) towards the next row, for a distance along the racing line. */
function locate(u: number): readonly [number, number] {
  const d = ((u % LAP) + LAP) % LAP
  let lo = 0
  let hi = N
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (DISTANCE[mid]! <= d) lo = mid
    else hi = mid
  }
  return [lo, (d - DISTANCE[lo]!) / (DISTANCE[lo + 1]! - DISTANCE[lo]!)]
}

/** Uniform Catmull–Rom: value and derivative (per unit of f) between b and c. */
function catmull(a: number, b: number, c: number, d: number, f: number): readonly [number, number] {
  const f2 = f * f
  const value = 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f2 + (3 * b - a - 3 * c + d) * f2 * f)
  const slope = 0.5 * (c - a + 2 * (2 * a - 5 * b + 4 * c - d) * f + 3 * (3 * b - a - 3 * c + d) * f2)
  return [value, slope]
}

/** Where a car is and how it sits: position, then Euler angles in YXZ order. */
export interface Pose {
  x: number
  y: number
  z: number
  /** Heading: rotation about +Y that turns +Z (the car's nose) along the track. */
  yaw: number
  /** Nose up is negative (rotation about the car's +X). */
  pitch: number
  /** Left side up is positive (rotation about the car's +Z). */
  roll: number
}

export const newPose = (): Pose => ({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0 })

/**
 * Pose on the racing line at distance `u`, moved `lateral` metres to the left (negative: right),
 * on the ground (gradient and camber). Writes into `out` (no allocation per frame).
 */
export function poseAt(u: number, lateral: number, out: Pose): Pose {
  const [i, f] = locate(u)
  const a = point(i - 1)
  const b = point(i)
  const c = point(i + 1)
  const d = point(i + 2)
  const [x, dx] = catmull(a.x, b.x, c.x, d.x, f)
  const [z, dz] = catmull(a.z, b.z, c.z, d.z, f)
  const [y, dy] = catmull(a.y, b.y, c.y, d.y, f)
  const len = Math.hypot(dx, dz)
  const tx = dx / len
  const tz = dz / len
  const camber = b.camber + (c.camber - b.camber) * f
  out.x = x + tz * lateral
  out.z = z - tx * lateral
  out.y = y + camber * lateral
  out.yaw = Math.atan2(tx, tz)
  out.pitch = -Math.atan2(dy, len)
  out.roll = Math.atan(camber)
  return out
}

/** Room from the racing line to the left and right edges at distance `u`, metres. */
export function roomAt(u: number): { readonly left: number; readonly right: number } {
  const [i, f] = locate(u)
  const b = point(i)
  const c = point(i + 1)
  return { left: b.roomLeft + (c.roomLeft - b.roomLeft) * f, right: b.roomRight + (c.roomRight - b.roomRight) * f }
}

/** Distance along the racing line of the row nearest to the centre-line row `index`. */
export const distanceOfRow = (index: number): number => DISTANCE[wrap(index)]!

// ---------------------------------------------------------------------------------------------
// Speed

const G = 9.81

/**
 * What a car can do, per kilogram. Defaults: a 2026 car in race trim (768 kg with driver,
 * about 750 kW from the engine and the MGU-K), tuned so that a lap of the line takes about the
 * time of a 2025 pole lap at Spa (1:40.5); race pace is slower (fuel, tyres): see RACE_PACE.
 */
export interface Pace {
  /** Mechanical grip: lateral acceleration per g of load. */
  readonly grip: number
  /** Downforce: extra lateral acceleration per (m/s)². */
  readonly aero: number
  /** Lateral acceleration ceiling, m/s². */
  readonly maxLateral: number
  /** Power, W/kg; traction limit, m/s²; drag, m/s² per (m/s)². */
  readonly power: number
  readonly traction: number
  readonly drag: number
  /** Braking: base deceleration (m/s²) plus aero braking per (m/s)². */
  readonly brake: number
  readonly brakeAero: number
  /** Top speed, m/s. */
  readonly topSpeed: number
}

export const QUALI_PACE: Pace = {
  grip: 1.8,
  aero: 0.0072,
  maxLateral: 6 * G,
  power: 937,
  traction: 12,
  drag: 0.0008,
  brake: 12,
  brakeAero: 0.0045,
  topSpeed: 92,
}

/** Race pace: fuel on board, tyres that have done a few laps (a lap of about 1:44). */
export const RACE_PACE: Pace = { ...QUALI_PACE, grip: 1.65, aero: 0.0064, maxLateral: 5.5 * G, power: 880 }

/** Smoothed curvature (1/m, positive turning left) and vertical curvature at each row. */
const CURVATURE = (() => {
  const heading = new Float64Array(N)
  for (let i = 0; i < N; i++) heading[i] = Math.atan2(point(i + 1).z - point(i).z, point(i + 1).x - point(i).x)
  const raw = new Float64Array(N)
  const rawVertical = new Float64Array(N)
  for (let i = 0; i < N; i++) {
    let turn = heading[i]! - heading[wrap(i - 1)]!
    turn = Math.atan2(Math.sin(turn), Math.cos(turn))
    const ds = DISTANCE[i + 1]! - DISTANCE[i]!
    const dsPrev = i > 0 ? DISTANCE[i]! - DISTANCE[i - 1]! : LAP - DISTANCE[N - 1]!
    // Heading measured in the frame (x right, z down the map) turns clockwise for a left turn.
    raw[i] = -turn / ((ds + dsPrev) / 2)
    rawVertical[i] = point(i - 1).y - 2 * point(i).y + point(i + 1).y
  }
  // Gaussian over about 8 m: the corner keeps its radius, the noise of the data goes.
  const smooth = (values: Float64Array, sigmaRows: number, scale: number) => {
    const out = new Float64Array(N)
    const reach = Math.ceil(sigmaRows * 3)
    for (let i = 0; i < N; i++) {
      let sum = 0
      let weight = 0
      for (let k = -reach; k <= reach; k++) {
        const w = Math.exp(-0.5 * (k / sigmaRows) ** 2)
        sum += w * values[wrap(i + k)]!
        weight += w
      }
      out[i] = (sum / weight) * scale
    }
    return out
  }
  const step = LAP / N
  return { plan: smooth(raw, 2, 1), vertical: smooth(rawVertical, 2, 1 / (step * step)) }
})()

/** Curvature of the racing line at distance `u` (1/m, positive turning left). */
export function curvatureAt(u: number): number {
  const [i, f] = locate(u)
  return CURVATURE.plan[i]! + (CURVATURE.plan[wrap(i + 1)]! - CURVATURE.plan[i]!) * f
}

/**
 * Vertical curvature of the racing line at distance `u` (1/m): positive in a dip, where the
 * car is pressed into the ground (the bottom of Eau Rouge), negative over a crest.
 */
export function verticalCurvatureAt(u: number): number {
  const [i, f] = locate(u)
  return CURVATURE.vertical[i]! + (CURVATURE.vertical[wrap(i + 1)]! - CURVATURE.vertical[i]!) * f
}

export interface SpeedProfile {
  /** Speed at each row of the racing line, m/s. */
  readonly speed: Float64Array
  /** Time to reach each row from the start gantry; time[ROW_COUNT] is the lap time, seconds. */
  readonly time: Float64Array
  readonly lapTime: number
}

/** The fastest speed at every point of a flying lap: corner limits, then braking and traction. */
export function speedProfile(pace: Pace = QUALI_PACE): SpeedProfile {
  const speed = new Float64Array(N)
  // Corner limit: v²·|κ| ≤ grip·(g + v²·κv) + aero·v², capped; found by bisection.
  for (let i = 0; i < N; i++) {
    const k = Math.abs(CURVATURE.plan[i]!)
    const kv = CURVATURE.vertical[i]!
    const lateral = (v: number) => Math.min(pace.maxLateral, pace.grip * Math.max(0.3 * G, G + v * v * kv) + pace.aero * v * v)
    let hi = pace.topSpeed
    if (k * hi * hi <= lateral(hi)) {
      speed[i] = hi
      continue
    }
    let lo = 1
    for (let it = 0; it < 40; it++) {
      const v = (lo + hi) / 2
      if (k * v * v <= lateral(v)) lo = v
      else hi = v
    }
    speed[i] = lo
  }
  const ds = (i: number) => DISTANCE[i + 1]! - DISTANCE[i]!
  const rise = (i: number) => point(i + 1).y - point(i).y
  // Twice around, so that the start of the lap knows how fast the end was.
  for (let pass = 0; pass < 2; pass++) {
    for (let k = 0; k < 2 * N; k++) {
      const a = k % N
      const b = wrap(a + 1)
      const v = speed[a]!
      const accel = Math.min(pace.traction, pace.power / Math.max(v, 1)) - pace.drag * v * v - (G * rise(a)) / ds(a)
      speed[b] = Math.min(speed[b]!, Math.sqrt(Math.max(1, v * v + 2 * accel * ds(a))))
    }
    for (let k = 2 * N; k > 0; k--) {
      const b = k % N
      const a = wrap(b - 1)
      const v = speed[b]!
      const decel = pace.brake + pace.brakeAero * v * v + (G * rise(a)) / ds(a)
      speed[a] = Math.min(speed[a]!, Math.sqrt(Math.max(1, v * v + 2 * decel * ds(a))))
    }
  }
  const time = new Float64Array(N + 1)
  for (let i = 0; i < N; i++) time[i + 1] = time[i]! + (2 * ds(i)) / (speed[i]! + speed[wrap(i + 1)]!)
  return { speed, time, lapTime: time[N]! }
}

/** Speed at distance `u` on a profile, m/s. */
export function speedAt(profile: SpeedProfile, u: number): number {
  const [i, f] = locate(u)
  return profile.speed[i]! + (profile.speed[wrap(i + 1)]! - profile.speed[i]!) * f
}

/** Distance covered after `t` seconds of laps on a profile, from the gantry (not wrapped). */
export function distanceAtTime(profile: SpeedProfile, t: number): number {
  const laps = Math.floor(t / profile.lapTime)
  const rest = t - laps * profile.lapTime
  let lo = 0
  let hi = N
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (profile.time[mid]! <= rest) lo = mid
    else hi = mid
  }
  // Constant acceleration between rows: solve for the distance travelled in the remaining time.
  const ds = DISTANCE[lo + 1]! - DISTANCE[lo]!
  const v0 = profile.speed[lo]!
  const v1 = profile.speed[wrap(lo + 1)]!
  const dt = rest - profile.time[lo]!
  const a = (v1 * v1 - v0 * v0) / (2 * ds)
  const along = Math.abs(a) < 1e-6 ? v0 * dt : Math.min(ds, v0 * dt + 0.5 * a * dt * dt)
  return laps * LAP + DISTANCE[lo]! + Math.max(0, along)
}

/**
 * The point of the racing line nearest to (x, z): its distance `u` (0 to LAP) and how far
 * (x, z) lies to its left (`d`, negative to the right). For placing things measured on the
 * model, such as the grid boxes; not meant for per-frame use.
 */
export function locateOnLine(x: number, z: number): { readonly u: number; readonly d: number } {
  let best = 0
  let bestDistance = Infinity
  for (let i = 0; i < N; i++) {
    const p = point(i)
    const distance = (p.x - x) ** 2 + (p.z - z) ** 2
    if (distance < bestDistance) {
      bestDistance = distance
      best = i
    }
  }
  // Refine on the segment either side of the nearest point.
  let u = DISTANCE[best]!
  let d = 0
  let nearest = Infinity
  for (const i of [best - 1, best]) {
    const a = point(i)
    const b = point(i + 1)
    const sx = b.x - a.x
    const sz = b.z - a.z
    const length = Math.hypot(sx, sz)
    const along = Math.min(Math.max(((x - a.x) * sx + (z - a.z) * sz) / length, 0), length)
    const px = a.x + (sx / length) * along
    const pz = a.z + (sz / length) * along
    const gap = Math.hypot(x - px, z - pz)
    if (gap < nearest) {
      nearest = gap
      u = (((i < 0 ? DISTANCE[wrap(i)]! : DISTANCE[i]!) + along) % LAP + LAP) % LAP
      // Left normal of the segment: (tz, −tx).
      d = ((x - px) * sz - (z - pz) * sx) / length
    }
  }
  return { u, d }
}
