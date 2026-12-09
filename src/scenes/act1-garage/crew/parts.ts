import { CapsuleGeometry, CylinderGeometry, SphereGeometry, TorusGeometry, type BufferGeometry } from 'three'
import { box, tube } from '../../../cars/geometry/shapes'
import { mergeAll } from '../../../lib/geometry'
import type { JointName } from './skeleton'

/** What a part is made of; each maps to one material. */
export type Fabric = 'top' | 'sleeve' | 'trousers' | 'skin' | 'gloves' | 'shoes' | 'headgear'

export interface PartKind {
  readonly name: string
  readonly fabric: Fabric
  /** Joints carrying this part: one instance per joint and per crew member. */
  readonly joints: readonly JointName[]
  readonly build: () => BufferGeometry
}

function capsule(radius: number, length: number, centerY: number, radial = 12): BufferGeometry {
  const geo = new CapsuleGeometry(radius, length, 4, radial)
  geo.translate(0, centerY, 0)
  return geo
}

function ellipsoid(radii: readonly [number, number, number], center: readonly [number, number, number]): BufferGeometry {
  const geo = new SphereGeometry(1, 20, 14)
  geo.scale(...radii)
  geo.translate(...center)
  return geo
}

/** Team shirt: a capsule widened at the shoulders and flattened front to back. */
function torso(): BufferGeometry {
  const geo = new CapsuleGeometry(0.155, 0.24, 6, 18)
  geo.translate(0, 0.21, 0)
  const pos = geo.attributes.position!
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i)
    const k = Math.min(1, Math.max(0, (y + 0.065) / 0.55))
    pos.setX(i, pos.getX(i) * (0.98 + 0.28 * k))
    pos.setZ(i, pos.getZ(i) * (0.78 - 0.06 * k))
  }
  geo.computeVertexNormals()
  return geo
}

/** Team cap, hair showing below it at the back, and radio headset with its microphone boom. */
function headgear(): BufferGeometry {
  const hair = new SphereGeometry(0.104, 18, 10, Math.PI, Math.PI, Math.PI * 0.22, Math.PI * 0.42)
  hair.scale(0.98, 1.12, 1.04)
  hair.translate(0, 0.1, 0.008)
  const crown = new SphereGeometry(0.109, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2)
  crown.scale(0.97, 0.92, 1.05)
  crown.translate(0, 0.118, 0)
  const brim = new CylinderGeometry(0.085, 0.085, 0.01, 20, 1, false, -Math.PI / 2, Math.PI)
  brim.scale(1, 1, 1.15)
  brim.translate(0, 0.122, 0.07)
  const band = new TorusGeometry(0.118, 0.008, 6, 20, Math.PI)
  band.translate(0, 0.1, -0.01)
  const cups = [-1, 1].map((side) => {
    const cup = new CylinderGeometry(0.042, 0.042, 0.03, 16)
    cup.rotateZ(Math.PI / 2)
    cup.translate(side * 0.108, 0.095, -0.005)
    return cup
  })
  const boom = tube(
    [
      [0.118, 0.08, 0.02],
      [0.1, 0.04, 0.08],
      [0.045, 0.025, 0.112],
    ],
    0.006,
    8,
  )
  return mergeAll([hair, crown, brim, band, ...cups, boom])
}

export const PARTS: readonly PartKind[] = [
  { name: 'pelvis', fabric: 'trousers', joints: ['pelvis'], build: () => ellipsoid([0.17, 0.13, 0.12], [0, -0.01, 0]) },
  { name: 'torso', fabric: 'top', joints: ['spine'], build: torso },
  {
    name: 'neck',
    fabric: 'skin',
    joints: ['neck'],
    build: () => {
      const geo = new CylinderGeometry(0.047, 0.052, 0.12, 12)
      geo.translate(0, 0.03, 0)
      return geo
    },
  },
  { name: 'head', fabric: 'skin', joints: ['head'], build: () => ellipsoid([0.095, 0.112, 0.102], [0, 0.1, 0.01]) },
  { name: 'headgear', fabric: 'headgear', joints: ['head'], build: headgear },
  { name: 'upperArm', fabric: 'sleeve', joints: ['shoulderL', 'shoulderR'], build: () => capsule(0.05, 0.2, -0.14) },
  { name: 'forearm', fabric: 'sleeve', joints: ['elbowL', 'elbowR'], build: () => capsule(0.042, 0.18, -0.12) },
  {
    name: 'hand',
    fabric: 'gloves',
    joints: ['wristL', 'wristR'],
    build: () => {
      const geo = capsule(0.036, 0.06, -0.06, 8)
      geo.scale(1, 1, 0.62)
      return geo
    },
  },
  { name: 'thigh', fabric: 'trousers', joints: ['hipL', 'hipR'], build: () => capsule(0.075, 0.3, -0.21) },
  { name: 'shin', fabric: 'trousers', joints: ['kneeL', 'kneeR'], build: () => capsule(0.056, 0.3, -0.2) },
  { name: 'shoe', fabric: 'shoes', joints: ['ankleL', 'ankleR'], build: () => box([0.1, 0.075, 0.27], [0, -0.022, 0.055]) },
]
