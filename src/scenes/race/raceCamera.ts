/**
 * The race director's cameras: each shot is tied to a car and to the track, so a shot written
 * once stays framed whatever the car does. Shots follow each other with straight cuts, like a
 * broadcast. Pure functions: no React, no allocation per frame.
 */
import { Euler, Vector3 } from 'three'
import type { CarSample } from './sim'
import { newPose, poseAt, roomAt } from './track'

/**
 * A camera placed relative to a car along the track: `along` metres ahead of it (negative:
 * behind), `side` metres to its left, `height` metres above the track; looking at the point
 * `lookAlong` / `lookSide` / `lookHeight` from the car, measured the same way.
 */
export interface Rig {
  readonly along: number
  readonly side: number
  readonly height: number
  readonly lookAlong: number
  readonly lookSide: number
  readonly lookHeight: number
}

interface ShotBase {
  /** Race time at which the shot starts (seconds); it lasts until the next one. */
  readonly at: number
  /** Index of the car the shot is about (in the act's scenario). */
  readonly car: number
  /** Vertical field of view in degrees at the start of the shot, and at its end. */
  readonly fov: number
  readonly fovTo?: number
  /** Vibration with speed, metres at 300 km/h: a camera on a car or a tracking vehicle. */
  readonly shake?: number
}

/** A tracking camera (camera car, helicopter, chase cam), moving with the car. */
export interface FollowShot extends ShotBase {
  readonly kind: 'follow'
  readonly rig: Rig
  /** Where the rig ends at the end of the shot (eased), for a camera that overtakes or rises. */
  readonly to?: Partial<Rig>
  /** How much of the car's lateral moves the camera follows (0: keeps to the racing line). */
  readonly latch?: number
}

/** A camera fixed by the track, panning to keep the car in frame. */
export interface FixedShot extends ShotBase {
  readonly kind: 'fixed'
  /** Its place: distance along the racing line, metres to the left of it, height. */
  readonly spot: { readonly u: number; readonly side: number; readonly height: number }
  /** Point aimed at, from the car: ahead, to the left, up. */
  readonly look?: { readonly along: number; readonly side: number; readonly height: number }
  /** A locked-off camera instead: aims at this point of the track, and the cars cross the frame. */
  readonly aim?: { readonly u: number; readonly side: number; readonly height: number }
  /** A long lens that zooms to keep this half-height (metres) framed around the car, near or far. */
  readonly zoom?: number
}

/** The camera on top of the car's airbox, looking down the track. */
export interface OnboardShot extends ShotBase {
  readonly kind: 'onboard'
}

export type RaceShot = FollowShot | FixedShot | OnboardShot

export interface RaceCameraFrame {
  readonly position: Vector3
  readonly target: Vector3
  fov: number
  /** Rotation about the view axis, radians: an onboard camera leans with the car. */
  roll: number
}

export const newCameraFrame = (): RaceCameraFrame => ({ position: new Vector3(), target: new Vector3(), fov: 30, roll: 0 })

/** Index of the shot playing at race time `t`, and how far into it (0–1). */
export function shotAt(shots: readonly RaceShot[], t: number, duration: number): { index: number; local: number } {
  let index = 0
  while (index < shots.length - 1 && t >= shots[index + 1]!.at) index++
  const start = shots[index]!.at
  const end = index < shots.length - 1 ? shots[index + 1]!.at : duration
  return { index, local: end > start ? Math.min(Math.max((t - start) / (end - start), 0), 1) : 0 }
}

const pose = newPose()
const euler = new Euler(0, 0, 0, 'YXZ')
const offset = new Vector3()
const ease = (f: number) => f * f * (3 - 2 * f)
const mix = (a: number, b: number | undefined, f: number) => (b === undefined ? a : a + (b - a) * f)

/** Small deterministic vibration, −1 to 1. */
function buzz(t: number, seed: number): number {
  return 0.5 * Math.sin(t * 47.3 + seed) + 0.3 * Math.sin(t * 71.9 + seed * 2.1) + 0.2 * Math.sin(t * 113.1 + seed * 3.7)
}

/** Point on the track at distance `u`, `side` metres left of the racing line, `height` up. */
function trackPoint(u: number, side: number, height: number, out: Vector3): Vector3 {
  poseAt(u, side, pose)
  return out.set(pose.x, pose.y + height, pose.z)
}

/** Frames shot `shot` at progress `local`, race time `t`, given where the cars are. */
export function frameShot(shot: RaceShot, local: number, t: number, cars: readonly CarSample[], out: RaceCameraFrame): RaceCameraFrame {
  const car = cars[shot.car]!
  const f = ease(local)
  out.fov = mix(shot.fov, shot.fovTo, f)
  out.roll = 0

  if (shot.kind === 'follow') {
    const r = shot.rig
    const to = shot.to ?? {}
    const lateral = car.d * (shot.latch ?? 0.7)
    trackPoint(car.u + mix(r.along, to.along, f), lateral + mix(r.side, to.side, f), mix(r.height, to.height, f), out.position)
    trackPoint(car.u + mix(r.lookAlong, to.lookAlong, f), lateral + mix(r.lookSide, to.lookSide, f), mix(r.lookHeight, to.lookHeight, f), out.target)
  } else if (shot.kind === 'fixed') {
    trackPoint(shot.spot.u, shot.spot.side, shot.spot.height, out.position)
    if (shot.aim) trackPoint(shot.aim.u, shot.aim.side, shot.aim.height, out.target)
    else {
      const look = shot.look ?? { along: 0, side: 0, height: 0.7 }
      trackPoint(car.u + look.along, car.d + look.side, look.height, out.target)
    }
    if (shot.zoom !== undefined) out.fov = zoomFov(out.position.distanceTo(out.target), shot.zoom)
  } else {
    // The T-cam on top of the roll hoop, behind the driver's head, looking down the car's axis.
    poseAt(car.u, car.d, pose)
    euler.set(pose.pitch, pose.yaw, pose.roll)
    offset.set(0, 1.3, -0.5).applyEuler(euler)
    out.position.set(pose.x + offset.x, pose.y + offset.y, pose.z + offset.z)
    offset.set(0, 0.2, 40).applyEuler(euler)
    out.target.copy(out.position).add(offset)
    out.roll = pose.roll
  }

  const shake = (shot.shake ?? 0) * Math.min(car.v / 83, 1.3)
  if (shake > 0) {
    out.position.x += buzz(t, 1) * shake
    out.position.y += buzz(t, 2) * shake
    out.target.y += buzz(t, 3) * shake * 0.5
  }
  return out
}

// ---------------------------------------------------------------------------------------------
// The visitor's cameras: on the car they follow.

/** Behind the car, a little above its rear wing: the chase camera of the games. */
export const chaseShot = (car: number): FollowShot => ({
  kind: 'follow',
  at: 0,
  car,
  rig: { along: -7.2, side: 0, height: 1.6, lookAlong: 14, lookSide: 0, lookHeight: 0.8 },
  latch: 0.92,
  fov: 42,
  shake: 0.015,
})

export const onboardShot = (car: number): OnboardShot => ({ kind: 'onboard', at: 0, car, fov: 58, shake: 0.006 })

/** Trackside cameras, one every TV_SPACING metres, alternately left and right of the track. */
const TV_SPACING = 130
/** A camera keeps the car until it is this far past, then the next one ahead takes over. */
const TV_PAST = 45
/** Half the height kept in frame around the car by the zoom, metres. */
const TV_FRAME = 3.2

/** Fixed pseudo-random value in [0, 1) for a camera position. */
function spotNoise(k: number): number {
  const x = Math.sin(k * 91.7 + 3.3) * 43758.5453
  return x - Math.floor(x)
}

/** The trackside camera that films the car at distance `u`: the first one it has not passed by more than TV_PAST. */
export function tvShot(u: number, car: number): FixedShot {
  const k = Math.ceil((u - TV_PAST) / TV_SPACING)
  const spot = k * TV_SPACING
  const room = roomAt(spot)
  const left = k % 2 === 0
  const side = left ? room.left + 5 + 4 * spotNoise(k) : -(room.right + 5 + 4 * spotNoise(k + 7))
  return { kind: 'fixed', at: 0, car, spot: { u: spot, side, height: 2.2 + 2.5 * spotNoise(k + 3) }, look: { along: 0, side: 0, height: 0.55 }, fov: 20 }
}

/** Field of view that keeps `half` metres above and below the aimed point in frame at `distance`. */
const zoomFov = (distance: number, half: number) => Math.min(Math.max((2 * Math.atan(half / distance) * 180) / Math.PI, 4), 40)

/** The long lens of a trackside camera: zoomed so that the car fills the same part of the frame. */
export function tvFov(frame: RaceCameraFrame): number {
  return zoomFov(frame.position.distanceTo(frame.target), TV_FRAME)
}

/** Around the car, as the visitor turned it: `yaw` from behind the car, `pitch` above the ground. */
export function frameOrbit(car: CarSample, view: { yaw: number; pitch: number; distance: number }, out: RaceCameraFrame): RaceCameraFrame {
  poseAt(car.u, car.d, pose)
  const heading = pose.yaw + Math.PI + view.yaw
  const flat = Math.cos(view.pitch) * view.distance
  out.target.set(pose.x, pose.y + 0.55, pose.z)
  out.position.set(pose.x + Math.sin(heading) * flat, pose.y + 0.55 + Math.sin(view.pitch) * view.distance, pose.z + Math.cos(heading) * flat)
  out.fov = 40
  out.roll = 0
  return out
}
