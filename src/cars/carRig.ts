import {
  Box3,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Vector3,
  type Material,
  type Object3D,
} from 'three'

/**
 * Moving parts of a car model: the wheels, which roll, and the rear lights, which flash while
 * the battery recharges.
 *
 * The models merge all four wheels into one mesh per material. Each wheel mesh is split once
 * into its front and rear halves, and each half hangs from a pivot on its axle: the two front
 * wheels share an axle line, as do the two rear ones, so one rotation per axle rolls both.
 * The rear lights are the model's own meshes (rain light on the crash structure, a strip on each
 * rear wing endplate); each car gets its own copy of their material so that it can flash alone.
 */
export interface CarRig {
  /** Pivots of the front and rear axles: rotate about X to roll. */
  readonly axles: readonly Group[]
  /** Rolling radius of the tyres, m. */
  readonly radius: number
  /** This car's rear-light materials. */
  readonly lights: readonly MeshStandardMaterial[]
}

/** Materials of the wheel meshes: hubs, brake discs, tyre treads and sidewalls. */
const WHEEL = /wheel_hub|disc|tread|sidewall|tyre|tire/i
/** Materials that only the tyres carry: their extent gives the axle and the radius. */
const TYRE = /tread|sidewall|tyre|tire/i
const REAR_LIGHT = /^rear_light/i

const AXLE_NAMES = ['axle-front', 'axle-rear'] as const

const rigged = new WeakSet<Object3D>()
const toRoot = new Matrix4()
const v = new Vector3()

/** Index of the triangles of `geometry` whose centre lies in front of `split` (car space Z). */
function halves(geometry: BufferGeometry, matrix: Matrix4, split: number): [number[], number[]] {
  const position = geometry.getAttribute('position')
  const index = geometry.getIndex()
  const count = index ? index.count : position.count
  const front: number[] = []
  const rear: number[] = []
  for (let t = 0; t < count; t += 3) {
    let z = 0
    const ids = [0, 1, 2].map((k) => (index ? index.getX(t + k) : t + k))
    for (const id of ids) z += v.fromBufferAttribute(position, id).applyMatrix4(matrix).z
    ;(z / 3 >= split ? front : rear).push(...ids)
  }
  return [front, rear]
}

function subset(geometry: BufferGeometry, ids: readonly number[]): BufferGeometry {
  const part = new BufferGeometry()
  for (const [name, attribute] of Object.entries(geometry.attributes)) part.setAttribute(name, attribute)
  const big = geometry.getAttribute('position').count > 65535
  part.setIndex(new BufferAttribute(big ? new Uint32Array(ids) : new Uint16Array(ids), 1))
  part.computeBoundingSphere()
  return part
}

/**
 * Splits the wheels of a loaded model (its cached original, before any clone) onto two axle
 * pivots. Does nothing on a model without recognisable wheel meshes, or the second time.
 */
export function rigWheels(root: Object3D): void {
  if (rigged.has(root)) return
  rigged.add(root)
  root.updateWorldMatrix(true, true)
  toRoot.copy(root.matrixWorld).invert()

  const wheels: Mesh[] = []
  root.traverse((o) => {
    if (o instanceof Mesh && WHEEL.test((o.material as Material).name)) wheels.push(o)
  })
  const tyres = wheels.filter((w) => TYRE.test((w.material as Material).name))
  if (tyres.length === 0) return

  // Axles: the tyres' extent, front and rear of the middle of the wheelbase.
  const all = new Box3()
  const local = (mesh: Mesh) => new Matrix4().multiplyMatrices(toRoot, mesh.matrixWorld)
  for (const t of tyres) {
    t.geometry.computeBoundingBox()
    all.union(t.geometry.boundingBox!.clone().applyMatrix4(local(t)))
  }
  const split = (all.min.z + all.max.z) / 2
  const boxes = [new Box3(), new Box3()]
  for (const t of tyres) {
    const matrix = local(t)
    const position = t.geometry.getAttribute('position')
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i).applyMatrix4(matrix)
      boxes[v.z >= split ? 0 : 1]!.expandByPoint(v)
    }
  }

  const axles = boxes.map((box, a) => {
    const pivot = new Group()
    pivot.name = AXLE_NAMES[a]!
    pivot.position.set(0, (box.min.y + box.max.y) / 2, (box.min.z + box.max.z) / 2)
    pivot.userData.radius = (box.max.y - box.min.y) / 2
    const offset = new Group()
    offset.position.copy(pivot.position).negate()
    pivot.add(offset)
    root.add(pivot)
    return offset
  })

  for (const wheel of wheels) {
    const matrix = local(wheel)
    const parts = halves(wheel.geometry, matrix, split)
    parts.forEach((ids, a) => {
      if (ids.length === 0) return
      const mesh = new Mesh(subset(wheel.geometry, ids), wheel.material)
      mesh.name = `${wheel.name}-${a === 0 ? 'front' : 'rear'}`
      matrix.decompose(mesh.position, mesh.quaternion, mesh.scale)
      mesh.castShadow = wheel.castShadow
      mesh.receiveShadow = wheel.receiveShadow
      axles[a]!.add(mesh)
    })
    wheel.removeFromParent()
  }
}

/** Rear light switched off: a dark red lens. */
const OFF = new Color('#2a0605')
/** Lit: bright enough to bloom. */
const ON = new Color('#ff1a14').multiplyScalar(5)

/**
 * The rig of one instance (a clone of a rigged model). Gives the instance its own rear-light
 * material, switched off.
 */
export function rigInstance(instance: Object3D): CarRig {
  const axles = AXLE_NAMES.map((n) => instance.getObjectByName(n)).filter((o): o is Group => o instanceof Group)
  const lights: MeshStandardMaterial[] = []
  instance.traverse((o) => {
    if (!(o instanceof Mesh) || !REAR_LIGHT.test((o.material as Material).name)) return
    const material = new MeshStandardMaterial({ name: 'rear-light', color: OFF, roughness: 0.3, metalness: 0 })
    material.emissive.copy(ON)
    material.emissiveIntensity = 0
    material.toneMapped = false
    o.material = material
    lights.push(material)
  })
  const radius = (axles[0]?.userData.radius as number | undefined) ?? 0.36
  return { axles, radius, lights }
}

/** Rolls the wheels to match `distance` travelled (m). */
export function rollWheels(rig: CarRig, distance: number): void {
  const angle = distance / rig.radius
  for (const axle of rig.axles) axle.rotation.x = angle
}

/** Switches the rear lights on or off. */
export function setRearLights(rig: CarRig, on: boolean): void {
  for (const m of rig.lights) m.emissiveIntensity = on ? 1 : 0
}

/** Rigs by instance group: set by the car component, read by whatever moves the car. */
export const carRigs = new WeakMap<Object3D, CarRig>()

/** The rig of the car inside `group` (searched once, then remembered). */
export function rigOf(group: Object3D): CarRig | null {
  const known = carRigs.get(group)
  if (known) return known
  let found: CarRig | null = null
  group.traverse((o) => {
    if (!found) found = carRigs.get(o) ?? null
  })
  if (found) carRigs.set(group, found)
  return found
}
