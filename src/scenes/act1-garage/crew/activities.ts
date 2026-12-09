import { resetPose, type Pose, type Rotation } from './skeleton'

/** Poses a crew member at time `t` (seconds). Writes into `pose`, allocates nothing. */
export type Activity = (pose: Pose, t: number) => void

const TAU = Math.PI * 2

function clamp01(x: number): number {
  return Math.min(1, Math.max(0, x))
}

function smooth(x: number): number {
  const v = clamp01(x)
  return v * v * (3 - 2 * v)
}

function wave(t: number, period: number, phase = 0): number {
  return Math.sin((t / period) * TAU + phase)
}

/**
 * 0 most of the time; once per `period`, eases to 1, holds for `hold` seconds, eases back.
 * Used for occasional gestures: looking up, a pause, a hand movement.
 */
export function episode(t: number, period: number, hold: number, offset = 0): number {
  const ease = 0.7
  const u = (((t + offset) % period) + period) % period
  if (u < ease) return smooth(u / ease)
  if (u < ease + hold) return 1
  return 1 - smooth((u - ease - hold) / ease)
}

function set(r: Rotation, x: number, y = 0, z = 0): void {
  r[0] = x
  r[1] = y
  r[2] = z
}

/** Arms hanging naturally, slightly away from the body. */
function relaxedArms(pose: Pose): void {
  const j = pose.joints
  set(j.shoulderL, 0.04, 0, 0.12)
  set(j.shoulderR, 0.04, 0, -0.12)
  set(j.elbowL, -0.18)
  set(j.elbowR, -0.18)
}

interface Spot {
  readonly x: number
  readonly z: number
  /** Heading: 0 faces +Z, π/2 faces +X. */
  readonly yaw: number
  /** Desynchronises identical activities. */
  readonly seed: number
}

function place(pose: Pose, { x, z, yaw }: Spot): void {
  resetPose(pose)
  pose.x = x
  pose.z = z
  pose.yaw = yaw
}

/** Engineer on a chair, typing, now and then leaning back to look at the big screens. */
export function seatedAtDesk(spot: Spot): Activity {
  return (pose, t) => {
    place(pose, spot)
    const j = pose.joints
    const s = spot.seed
    pose.lift = -0.4
    set(j.hipL, -1.5, 0, 0.1)
    set(j.hipR, -1.5, 0, -0.1)
    set(j.kneeL, 1.42)
    set(j.kneeR, 1.42)

    const look = episode(t, 11, 2.6, s * 3.7)
    set(j.spine, 0.12 + 0.03 * wave(t, 6.5, s) - 0.14 * look)
    set(j.shoulderL, -0.5 + 0.2 * look, 0, 0.16)
    set(j.shoulderR, -0.5 + 0.2 * look, 0, -0.16)
    set(j.elbowL, -1.2 + 0.25 * look)
    set(j.elbowR, -1.2 + 0.25 * look)
    // Typing: short alternating taps.
    const typing = 1 - look
    set(j.wristL, 0.2 + 0.12 * Math.max(0, wave(t, 0.26, s)) * typing)
    set(j.wristR, 0.2 + 0.12 * Math.max(0, wave(t, 0.26, s + Math.PI)) * typing)
    set(j.neck, 0, (s % 2 > 1 ? 0.3 : -0.3) * look)
    set(j.head, 0.1 - 0.42 * look)
  }
}

/** Mechanic kneeling at a wheel, working on the hub, sitting back now and then. */
export function kneelAtWheel(spot: Spot): Activity {
  return (pose, t) => {
    place(pose, spot)
    const j = pose.joints
    const s = spot.seed
    pose.lift = -0.45
    // Right knee on the floor, left foot planted forward.
    set(j.hipR, 0.12, 0, -0.06)
    set(j.kneeR, 1.42)
    set(j.ankleR, 0.5)
    set(j.hipL, -1.42, 0, 0.12)
    set(j.kneeL, 1.42)

    // Torso leant well forward, arms hanging down to the hub (about 0.45 m ahead, 0.36 m high).
    const rest = episode(t, 9, 1.8, s * 2.3)
    const work = 1 - rest
    const lean = 0.75 - 0.5 * rest + 0.04 * wave(t, 3.1, s)
    set(j.spine, lean)
    // Arms follow the torso when it leans: cancel the lean to bring them back towards the wheel.
    const reach = 0.15 + 0.08 * wave(t, 1.9, s) * work
    set(j.shoulderL, -lean - reach, 0, 0.2)
    set(j.shoulderR, -lean - reach - 0.05, 0, -0.2)
    set(j.elbowL, -0.45 - 0.15 * wave(t, 0.8, s) * work - 0.3 * rest)
    set(j.elbowR, -0.5 - 0.15 * wave(t, 0.8, s + 1.3) * work - 0.3 * rest)
    set(j.wristR, 0.2 * wave(t, 0.5, s) * work, 0, 0.3 * wave(t, 0.5, s) * work)
    set(j.head, -0.1 - 0.2 * rest, 0.15 * wave(t, 5, s))
  }
}

/** Mechanic crouched in front of the tyre stacks, checking the blankets. */
export function crouchAtTyres(spot: Spot): Activity {
  return (pose, t) => {
    place(pose, spot)
    const j = pose.joints
    const s = spot.seed
    pose.lift = -0.5
    set(j.hipL, -1.75, 0, 0.18)
    set(j.hipR, -1.75, 0, -0.18)
    set(j.kneeL, 2.1)
    set(j.kneeR, 2.1)
    set(j.ankleL, -0.35)
    set(j.ankleR, -0.35)

    const reach = episode(t, 6, 2.2, s * 1.9)
    const lean = 0.42 + 0.08 * reach
    set(j.spine, lean)
    set(j.shoulderL, -lean - 0.75, 0, 0.2)
    set(j.shoulderR, -lean - 0.55 - 0.6 * reach + 0.08 * wave(t, 1.1, s), 0, -0.2)
    set(j.elbowL, -0.9)
    set(j.elbowR, -0.8 + 0.4 * reach)
    set(j.wristR, 0.15 * wave(t, 0.6, s))
    set(j.head, 0.25 - 0.25 * reach, 0.2 * wave(t, 7, s))
  }
}

/** Standing, weight shifting from one leg to the other; optionally talking with the hands. */
export function standAndTalk(spot: Spot & { readonly talking: boolean }): Activity {
  return (pose, t) => {
    place(pose, spot)
    const j = pose.joints
    const s = spot.seed
    relaxedArms(pose)
    const shift = wave(t, 7.5, s)
    set(j.pelvis, 0, 0.05 * shift, 0.035 * shift)
    set(j.hipL, 0, 0, -0.035 * shift)
    set(j.hipR, 0, 0, -0.035 * shift)
    set(j.kneeL, 0.1 + 0.1 * Math.max(0, shift))
    set(j.kneeR, 0.1 + 0.1 * Math.max(0, -shift))
    set(j.spine, 0.02, -0.04 * shift, -0.03 * shift)

    if (spot.talking) {
      const g = episode(t, 4.6, 1.9, s)
      const h = episode(t, 7.3, 1.2, s + 2.5)
      set(j.shoulderR, -0.15 - 0.4 * g + 0.06 * wave(t, 0.9, s) * g, 0, -0.14 - 0.1 * g)
      set(j.elbowR, -0.3 - 1.0 * g)
      set(j.wristR, 0.25 * wave(t, 0.7, s) * g, 0.4 * g)
      set(j.shoulderL, 0.04 - 0.3 * h, 0, 0.14)
      set(j.elbowL, -0.2 - 0.9 * h)
      set(j.head, 0.05 * wave(t, 2.1, s), 0.12 * wave(t, 5.3, s))
    } else {
      // Listening: arms folded behind the back, small nods.
      set(j.shoulderL, 0.35, 0, 0.12)
      set(j.shoulderR, 0.35, 0, -0.12)
      set(j.elbowL, -0.5, -0.4)
      set(j.elbowR, -0.5, 0.4)
      set(j.head, 0.06 + 0.06 * Math.max(0, wave(t, 1.4, s)) * episode(t, 5, 1.5, s), 0.1 * wave(t, 6, s))
    }
  }
}

interface Walk {
  /** Walks back and forth along X between `from` and `to`, at depth `z`. */
  readonly from: number
  readonly to: number
  readonly z: number
  /** Metres per second at cruising pace. */
  readonly speed: number
  /** Seconds spent turning round at each end. */
  readonly pause: number
  readonly seed: number
}

/** Length of a full gait cycle (two steps), in metres. */
export const STRIDE = 1.45

/** Walking up and down a line, turning round at each end. Feet follow the distance covered. */
export function walkBackAndForth(walk: Walk): Activity {
  const length = Math.abs(walk.to - walk.from)
  const direction = Math.sign(walk.to - walk.from) || 1
  const walkTime = length / walk.speed
  const leg = walkTime + walk.pause
  // Heading along +X is π/2. Turning round always continues the same way, so yaw stays continuous.
  const heading = direction > 0 ? Math.PI / 2 : -Math.PI / 2
  /** Distance covered after `u` seconds of a leg: cruising, with eased starts and stops. */
  const covered = (u: number) => {
    const ramp = Math.min(0.8, walkTime / 3)
    const cruise = walkTime - ramp
    const v = length / cruise
    if (u <= ramp) return (v * u * u) / (2 * ramp)
    if (u <= walkTime - ramp) return (v * ramp) / 2 + v * (u - ramp)
    const r = walkTime - u
    return length - (v * r * r) / (2 * ramp)
  }
  const speedAt = (u: number) => {
    const ramp = Math.min(0.8, walkTime / 3)
    return clamp01(Math.min(u / ramp, (walkTime - u) / ramp))
  }

  return (pose, t) => {
    resetPose(pose)
    const j = pose.joints
    const s = walk.seed
    const cycle = (((t + s * 5) % (2 * leg)) + 2 * leg) % (2 * leg)
    const back = cycle >= leg
    const u = back ? cycle - leg : cycle
    const sign = back ? -direction : direction
    const start = back ? walk.to : walk.from
    pose.z = walk.z

    let distance: number
    let g: number
    if (u < walkTime) {
      distance = covered(u)
      g = speedAt(u)
      pose.x = start + sign * distance
      pose.yaw = heading + (back ? Math.PI : 0)
    } else {
      // Turning round on the spot.
      distance = length
      g = 0
      pose.x = start + sign * length
      pose.yaw = heading + (back ? Math.PI : 0) + Math.PI * smooth((u - walkTime) / walk.pause)
    }

    const phase = ((distance + (back ? length : 0)) / STRIDE) * TAU
    const sin = Math.sin(phase)
    const cos = Math.cos(phase)
    // Legs: the swinging leg bends its knee, the planted one stays almost straight.
    set(j.hipL, -0.42 * sin * g)
    set(j.hipR, 0.42 * sin * g)
    set(j.kneeL, 0.08 + 0.75 * Math.max(0, cos) * g)
    set(j.kneeR, 0.08 + 0.75 * Math.max(0, -cos) * g)
    set(j.ankleL, (0.42 * sin - 0.5 * Math.max(0, cos)) * g * 0.6)
    set(j.ankleR, (-0.42 * sin - 0.5 * Math.max(0, -cos)) * g * 0.6)
    pose.lift = g * (0.022 * Math.cos(2 * phase) - 0.022)
    set(j.pelvis, 0, 0.08 * sin * g, 0.03 * Math.cos(phase) * g)
    // Arms swing against the legs.
    set(j.shoulderL, 0.32 * sin * g + 0.04, 0, 0.11)
    set(j.shoulderR, -0.32 * sin * g + 0.04, 0, -0.11)
    set(j.elbowL, -0.25 - 0.2 * Math.max(0, -sin) * g)
    set(j.elbowR, -0.25 - 0.2 * Math.max(0, sin) * g)
    set(j.spine, 0.04 * g, -0.1 * sin * g)
    set(j.head, 0.03, 0.25 * wave(t, 6.4, s) * (1 - g * 0.6))
  }
}
