import { Box3, BoxGeometry, BufferGeometry, Group, Mesh, MeshStandardMaterial } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { describe, expect, it } from 'vitest'
import { carRigs, rigInstance, rigOf, rigWheels, rollWheels, setRearLights } from './carRig'

const named = (name: string) => new MeshStandardMaterial({ name })

/** Four tyres merged into one mesh, as in the models: radius 0.35, axles at z = 1.6 and -1.8. */
function tyres(): BufferGeometry {
  const parts = [
    [0.8, 1.6],
    [-0.8, 1.6],
    [0.8, -1.8],
    [-0.8, -1.8],
  ].map(([x, z]) => new BoxGeometry(0.4, 0.7, 0.7).translate(x!, 0.35, z!))
  return mergeGeometries(parts)!
}

function model(): Group {
  const root = new Group()
  root.add(Object.assign(new Mesh(tyres(), named('tread_medium')), { name: 'tread' }))
  root.add(new Mesh(tyres(), named('wheel_hub')))
  root.add(new Mesh(new BoxGeometry(1, 0.5, 4), named('body')))
  const light = new Mesh(new BoxGeometry(0.1, 0.1, 0.05).translate(0, 0.4, -2.4), named('rear_light'))
  root.add(light)
  return root
}

describe('car rig', () => {
  it('hangs the front and rear wheels from one pivot per axle', () => {
    const root = model()
    rigWheels(root)
    const front = root.getObjectByName('axle-front')!
    const rear = root.getObjectByName('axle-rear')!
    expect(front.position.z).toBeCloseTo(1.6)
    expect(rear.position.z).toBeCloseTo(-1.8)
    expect(front.position.y).toBeCloseTo(0.35)
    expect(front.userData.radius).toBeCloseTo(0.35)
    // Tyre and hub, front and rear: four halves; the original wheel meshes are gone.
    const halves: string[] = []
    root.traverse((o) => {
      if (o instanceof Mesh && /front|rear/.test(o.name)) halves.push(o.name)
    })
    expect(halves).toHaveLength(4)
    expect(root.children.filter((o) => o instanceof Mesh)).toHaveLength(2)
  })

  it('keeps every wheel where it was until it rolls', () => {
    const root = model()
    const before = new Box3().setFromObject(root.children[0]!)
    rigWheels(root)
    const after = new Box3()
    root.traverse((o) => {
      if (o instanceof Mesh && o.name.startsWith('tread')) after.union(new Box3().setFromObject(o))
    })
    expect(after.min.distanceTo(before.min)).toBeLessThan(1e-6)
    expect(after.max.distanceTo(before.max)).toBeLessThan(1e-6)
  })

  it('rolls both axles by distance over radius', () => {
    const root = model()
    rigWheels(root)
    const rig = rigInstance(root.clone(true))
    rollWheels(rig, 0.7)
    expect(rig.axles).toHaveLength(2)
    for (const axle of rig.axles) expect(axle.rotation.x).toBeCloseTo(0.7 / 0.35)
  })

  it('gives each car its own rear lights', () => {
    const root = model()
    rigWheels(root)
    const a = rigInstance(root.clone(true))
    const b = rigInstance(root.clone(true))
    expect(a.lights).toHaveLength(1)
    setRearLights(a, true)
    expect(a.lights[0]!.emissiveIntensity).toBe(1)
    expect(b.lights[0]!.emissiveIntensity).toBe(0)
  })

  it('finds the rig of a car from its parent group', () => {
    const root = model()
    rigWheels(root)
    const instance = root.clone(true)
    const rig = rigInstance(instance)
    carRigs.set(instance, rig)
    const group = new Group()
    expect(rigOf(group)).toBeNull()
    group.add(instance)
    expect(rigOf(group)).toBe(rig)
  })
})
