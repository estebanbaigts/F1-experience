/**
 * Development only: `?cam=px,py,pz,tx,ty,tz[,fov]` locks the camera on a given point of view,
 * to inspect a corner of a set without scrolling to it. Ignored in production builds.
 */
export interface DebugCamera {
  readonly position: readonly [number, number, number]
  readonly target: readonly [number, number, number]
  readonly fov: number
}

function parse(): DebugCamera | null {
  if (!import.meta.env.DEV) return null
  const values = new URLSearchParams(window.location.search).get('cam')?.split(',').map(Number)
  if (!values || values.length < 6 || values.some((v) => !Number.isFinite(v))) return null
  const [px, py, pz, tx, ty, tz, fov = 35] = values as [number, number, number, number, number, number, number?]
  return { position: [px, py, pz], target: [tx, ty, tz], fov }
}

export const debugCamera = parse()
