import { CanvasTexture, MeshBasicMaterial, PlaneGeometry, type Group } from 'three'

/**
 * Per-car objects the race loop moves every frame. Wheels and rear lights belong to each car's
 * rig (cars/carRig.ts).
 */
export const raceCars = {
  groups: [] as (Group | null)[],
}

/** Soft dark patch under each car: grounds it where the sun's shadow does not reach. */
const shared: { blob?: { geometry: PlaneGeometry; material: MeshBasicMaterial } } = {}
export function getBlob() {
  if (shared.blob) return shared.blob
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  gradient.addColorStop(0, 'rgba(0,0,0,0.9)')
  gradient.addColorStop(0.55, 'rgba(0,0,0,0.6)')
  gradient.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, size, size)
  const geometry = new PlaneGeometry(2.5, 6.2)
  geometry.rotateX(-Math.PI / 2)
  const material = new MeshBasicMaterial({
    map: new CanvasTexture(canvas),
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  })
  shared.blob = { geometry, material }
  return shared.blob
}
