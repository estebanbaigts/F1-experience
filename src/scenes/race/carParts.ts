import { Box3, BoxGeometry, CanvasTexture, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, type Group } from 'three'

/**
 * Per-car objects the race loop moves every frame: the car, and its rear lights (2026 cars carry
 * one on the crash structure and one on each rear wing endplate; they flash while the battery
 * recharges).
 */
export const raceCars = {
  groups: [] as (Group | null)[],
  lights: [] as (Group | null)[],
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

/** Rear light: unlit red, bright enough to bloom. */
export const lightMaterial = new MeshBasicMaterial({ color: '#ff1a14', toneMapped: false })
lightMaterial.color.multiplyScalar(6)
export const centreLight = new BoxGeometry(0.16, 0.05, 0.03)
export const endplateLight = new BoxGeometry(0.025, 0.16, 0.05)

const measured = new WeakSet<Group>()
const toCar = new Matrix4()
const part = new Box3()

/** Fits the rear lights to the back of the car, once its model has loaded into the group. */
export function fitRearLights(car: Group, lights: Group): void {
  if (measured.has(car)) return
  car.updateWorldMatrix(true, true)
  toCar.copy(car.matrixWorld).invert()
  const box = new Box3()
  car.traverse((o) => {
    if (!(o instanceof Mesh) || o.parent === lights || o.geometry === getBlob().geometry) return
    o.geometry.computeBoundingBox()
    part.copy(o.geometry.boundingBox!).applyMatrix4(o.matrixWorld).applyMatrix4(toCar)
    box.union(part)
  })
  if (box.isEmpty()) return
  const [centre, left, right] = lights.children as [Mesh, Mesh, Mesh]
  centre.position.set(0, 0.42, box.min.z + 0.04)
  left.position.set(box.max.x - 0.08, 0.78, box.min.z + 0.1)
  right.position.set(box.min.x + 0.08, 0.78, box.min.z + 0.1)
  measured.add(car)
}

