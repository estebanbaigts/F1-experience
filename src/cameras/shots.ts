import { CatmullRomCurve3, Vector3 } from 'three'

export type V3 = readonly [number, number, number]

/** A camera key: where the camera is, what it looks at, which lens. */
export interface Shot {
  /** Position in the act, 0–1. Shots must be in increasing order. */
  readonly at: number
  readonly position: V3
  readonly target: V3
  /** Vertical field of view in degrees (24 ≈ 85 mm, 34 ≈ 50 mm on full frame). */
  readonly fov: number
}

export interface CameraPose {
  readonly position: Vector3
  readonly target: Vector3
  fov: number
}

/**
 * A camera move through a list of shots: positions and targets follow centripetal
 * Catmull-Rom splines, so the camera never stops dead between two keys.
 */
export class CameraPath {
  private readonly positions: CatmullRomCurve3
  private readonly targets: CatmullRomCurve3
  private readonly times: readonly number[]
  private readonly shots: readonly Shot[]

  constructor(shots: readonly Shot[]) {
    if (shots.length < 2) throw new Error('A camera path needs at least two shots')
    shots.forEach((s, i) => {
      if (i > 0 && s.at <= shots[i - 1]!.at) throw new Error('Shots must be ordered by `at`')
    })
    this.positions = new CatmullRomCurve3(shots.map((s) => new Vector3(...s.position)), false, 'centripetal')
    this.targets = new CatmullRomCurve3(shots.map((s) => new Vector3(...s.target)), false, 'centripetal')
    this.times = shots.map((s) => s.at)
    this.shots = shots
  }

  /** Index of the shot segment containing `t`, and the local progress inside it. */
  segment(t: number): { index: number; local: number } {
    const times = this.times
    const clamped = Math.min(Math.max(t, times[0]!), times[times.length - 1]!)
    let i = 0
    while (i < times.length - 2 && clamped > times[i + 1]!) i++
    const span = times[i + 1]! - times[i]!
    return { index: i, local: (clamped - times[i]!) / span }
  }

  sample(t: number, out: CameraPose): CameraPose {
    const { index, local } = this.segment(t)
    // Curve parameter: keys are evenly spaced along the spline (getPoint, not getPointAt).
    const u = (index + local) / (this.shots.length - 1)
    this.positions.getPoint(u, out.position)
    this.targets.getPoint(u, out.target)
    const a = this.shots[index]!.fov
    const b = this.shots[index + 1]!.fov
    const eased = local * local * (3 - 2 * local)
    out.fov = a + (b - a) * eased
    return out
  }
}

export function createPose(): CameraPose {
  return { position: new Vector3(), target: new Vector3(), fov: 30 }
}
