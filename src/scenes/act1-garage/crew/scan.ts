import { Euler, Matrix4, Quaternion, Vector3, type Object3D } from 'three'
import { JOINTS, JOINT_NAMES, type JointName, type Pose } from './skeleton'

/**
 * The bone of the scanned characters' rig (Renderpeople) that follows each joint of the crew
 * skeleton. Bone names end with a serial number and, in the animated samples, start with the
 * character's name.
 */
export const RIG_BONES: Record<JointName, RegExp> = {
  pelvis: /(^|_)hip_\d+$/,
  spine: /(^|_)spine_01_\d+$/,
  neck: /(^|_)neck_\d+$/,
  head: /(^|_)head_\d+$/,
  shoulderL: /(^|_)upperarm_l_\d+$/,
  shoulderR: /(^|_)upperarm_r_\d+$/,
  elbowL: /(^|_)lowerarm_l_\d+$/,
  elbowR: /(^|_)lowerarm_r_\d+$/,
  wristL: /(^|_)hand_l_\d+$/,
  wristR: /(^|_)hand_r_\d+$/,
  hipL: /(^|_)upperleg_l_\d+$/,
  hipR: /(^|_)upperleg_r_\d+$/,
  kneeL: /(^|_)lowerleg_l_\d+$/,
  kneeR: /(^|_)lowerleg_r_\d+$/,
  ankleL: /(^|_)foot_l_\d+$/,
  ankleR: /(^|_)foot_r_\d+$/,
}

/** Limbs straightened to hang (or stand) vertically in the rest pose: [upper, lower, end]. */
const LIMBS: readonly (readonly [JointName, JointName, JointName])[] = [
  ['shoulderL', 'elbowL', 'wristL'],
  ['shoulderR', 'elbowR', 'wristR'],
  ['hipL', 'kneeL', 'ankleL'],
  ['hipR', 'kneeR', 'ankleR'],
]

const DOWN = new Vector3(0, -1, 0)
const STANDING_PELVIS = JOINTS.pelvis.offset[1]

/**
 * A scanned character driven by the crew skeleton. The crew's poses are rotations from a rest pose
 * where every joint is unrotated, the figure faces +Z and the limbs hang straight down; the scans
 * are bound in a T or A pose, facing +Z too. The rig first lowers their arms and straightens their
 * legs into that rest pose, then gives each mapped bone, every frame, the world rotation of its
 * joint applied on top of its rest orientation. Everything is computed in the character's own
 * space (its root's), so the root can be placed, turned and scaled freely.
 */
export interface ScanRig {
  /** The rig's bones, parents before children. */
  readonly bones: readonly Object3D[]
  /** Index of each bone's parent in `bones`, or −1 when the parent is not a bone. */
  readonly parents: Int16Array
  /** Rotation, in the character's space, of the non-bone parent of a top-level bone. */
  readonly outside: readonly Quaternion[]
  /** The crew joint each bone follows, if any. */
  readonly joints: readonly (JointName | null)[]
  readonly restLocal: readonly Quaternion[]
  /** Rest orientation of each bone in the character's space. */
  readonly restWorld: readonly Quaternion[]
  /** Index of the pelvis bone, its rest height (character units) and its parent's inverse matrix. */
  readonly pelvis: number
  readonly pelvisHeight: number
  readonly pelvisParentInverse: Matrix4
  /** Scratch: the bones' world rotations this frame, and the crew joints'. */
  readonly world: Quaternion[]
  readonly crew: Record<JointName, Quaternion>
}

const m = new Matrix4()
const q = new Quaternion()
const v = new Vector3()
const w = new Vector3()
const scale = new Vector3()

function depth(o: Object3D): number {
  let d = 0
  for (let p = o.parent; p; p = p.parent) d++
  return d
}

/**
 * Builds the rig of a character whose bones are already in their bind pose (for a skinned mesh:
 * `skeleton.pose()`). `root` is the character's top object: the space the rig works in.
 */
export function createScanRig(root: Object3D, bones: readonly Object3D[]): ScanRig {
  const ordered = [...bones].sort((a, b) => depth(a) - depth(b))
  const index = new Map(ordered.map((b, i) => [b, i]))
  const find = (joint: JointName) => ordered.findIndex((b) => RIG_BONES[joint].test(b.name))

  root.updateMatrixWorld(true)
  const rootInverse = new Matrix4().copy(root.matrixWorld).invert()
  const inRoot = (o: Object3D, out: Matrix4) => out.multiplyMatrices(rootInverse, o.matrixWorld)
  const rotationOf = (o: Object3D | null, out: Quaternion) => {
    if (!o || o === root) return out.identity()
    inRoot(o, m).decompose(v, out, scale)
    return out
  }
  const positionOf = (o: Object3D, out: Vector3) => out.setFromMatrixPosition(inRoot(o, m))

  // Rest pose: each limb segment turned to point straight down, children following.
  const turnDown = (from: number, to: number) => {
    if (from < 0 || to < 0) return
    const bone = ordered[from]!
    const direction = positionOf(ordered[to]!, w).sub(positionOf(bone, v)).normalize()
    const turn = new Quaternion().setFromUnitVectors(direction, DOWN)
    const world = turn.multiply(rotationOf(bone, q))
    bone.quaternion.copy(rotationOf(bone.parent, new Quaternion()).invert().multiply(world))
    root.updateMatrixWorld(true)
  }
  for (const [upper, lower, end] of LIMBS) {
    turnDown(find(upper), find(lower))
    turnDown(find(lower), find(end))
  }

  const parents = new Int16Array(ordered.length)
  const outside: Quaternion[] = []
  ordered.forEach((bone, i) => {
    parents[i] = bone.parent ? (index.get(bone.parent) ?? -1) : -1
    outside.push(parents[i] < 0 ? rotationOf(bone.parent, new Quaternion()) : new Quaternion())
  })
  const joints = ordered.map((bone) => JOINT_NAMES.find((j) => RIG_BONES[j].test(bone.name)) ?? null)

  const pelvis = find('pelvis')
  if (pelvis < 0) throw new Error('createScanRig: no pelvis bone')
  const pelvisBone = ordered[pelvis]!
  const pelvisParentInverse = new Matrix4()
  if (pelvisBone.parent && pelvisBone.parent !== root) inRoot(pelvisBone.parent, pelvisParentInverse).invert()

  const crew = {} as Record<JointName, Quaternion>
  for (const name of JOINT_NAMES) crew[name] = new Quaternion()

  return {
    bones: ordered,
    parents,
    outside,
    joints,
    restLocal: ordered.map((b) => b.quaternion.clone()),
    restWorld: ordered.map((b) => rotationOf(b, new Quaternion())),
    pelvis,
    pelvisHeight: positionOf(pelvisBone, v).y,
    pelvisParentInverse,
    world: ordered.map(() => new Quaternion()),
    crew,
  }
}

const euler = new Euler()
const local = new Quaternion()
const target = new Vector3()

/**
 * Poses the character like the crew skeleton (joint rotations and the pelvis lift). Where it
 * stands (`pose.x`, `pose.z`, `pose.yaw`) is for the caller to apply to the character's root.
 */
export function poseScan(rig: ScanRig, pose: Pose): void {
  for (const name of JOINT_NAMES) {
    const joint = rig.crew[name].setFromEuler(euler.fromArray(pose.joints[name]))
    const parent = JOINTS[name].parent
    if (parent) joint.premultiply(rig.crew[parent])
  }
  rig.bones.forEach((bone, i) => {
    const p = rig.parents[i]!
    const parent = p >= 0 ? rig.world[p]! : rig.outside[i]!
    const joint = rig.joints[i]
    if (joint) local.copy(parent).invert().multiply(q.multiplyQuaternions(rig.crew[joint], rig.restWorld[i]!))
    else local.copy(rig.restLocal[i]!)
    bone.quaternion.copy(local)
    rig.world[i]!.multiplyQuaternions(parent, local)
  })
  // The pelvis rises and sinks with the crew's, in proportion to this character's legs; it stays
  // centred over the character's root.
  const height = (rig.pelvisHeight * (STANDING_PELVIS + pose.lift)) / STANDING_PELVIS
  rig.bones[rig.pelvis]!.position.copy(target.set(0, height, 0).applyMatrix4(rig.pelvisParentInverse))
}
