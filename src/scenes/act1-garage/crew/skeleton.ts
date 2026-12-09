import { Object3D } from 'three'

/**
 * A simple humanoid skeleton for the garage crew. Metres, standing pose, facing +Z.
 * The figure's left side is +X. Rotations are Euler XYZ in each joint's parent space:
 * a negative X rotation of a hip or shoulder raises the limb forward, a positive X rotation
 * of a knee folds the shin backwards, a negative X rotation of an elbow folds the forearm forward.
 * A positive X rotation of the spine leans the torso forward, and swings the arms back with it:
 * shoulders must subtract the lean to keep the arms where they were.
 */
export const JOINTS = {
  pelvis: { parent: null, offset: [0, 0.94, 0] },
  spine: { parent: 'pelvis', offset: [0, 0.06, 0] },
  neck: { parent: 'spine', offset: [0, 0.47, 0] },
  head: { parent: 'neck', offset: [0, 0.08, 0] },
  shoulderL: { parent: 'spine', offset: [0.19, 0.42, 0] },
  shoulderR: { parent: 'spine', offset: [-0.19, 0.42, 0] },
  elbowL: { parent: 'shoulderL', offset: [0, -0.29, 0] },
  elbowR: { parent: 'shoulderR', offset: [0, -0.29, 0] },
  wristL: { parent: 'elbowL', offset: [0, -0.26, 0] },
  wristR: { parent: 'elbowR', offset: [0, -0.26, 0] },
  hipL: { parent: 'pelvis', offset: [0.095, -0.05, 0] },
  hipR: { parent: 'pelvis', offset: [-0.095, -0.05, 0] },
  kneeL: { parent: 'hipL', offset: [0, -0.43, 0] },
  kneeR: { parent: 'hipR', offset: [0, -0.43, 0] },
  ankleL: { parent: 'kneeL', offset: [0, -0.4, 0] },
  ankleR: { parent: 'kneeR', offset: [0, -0.4, 0] },
} as const satisfies Record<string, { parent: string | null; offset: readonly [number, number, number] }>

export type JointName = keyof typeof JOINTS
export const JOINT_NAMES = Object.keys(JOINTS) as JointName[]

export type Rotation = [number, number, number]

/** Where a crew member stands and how each joint is bent. Mutated in place every frame. */
export interface Pose {
  x: number
  z: number
  /** Heading around Y: 0 faces +Z, π/2 faces +X. */
  yaw: number
  /** Vertical offset of the pelvis (negative to sit, kneel or crouch). */
  lift: number
  joints: Record<JointName, Rotation>
}

export function createPose(): Pose {
  const joints = {} as Record<JointName, Rotation>
  for (const name of JOINT_NAMES) joints[name] = [0, 0, 0]
  return { x: 0, z: 0, yaw: 0, lift: 0, joints }
}

export function resetPose(pose: Pose): void {
  pose.lift = 0
  for (const name of JOINT_NAMES) pose.joints[name].fill(0)
}

export interface Skeleton {
  readonly root: Object3D
  readonly joints: Record<JointName, Object3D>
}

/** Joint hierarchy only: parts are drawn by instanced meshes that copy the joints' world matrices. */
export function buildSkeleton(): Skeleton {
  const root = new Object3D()
  const joints = {} as Record<JointName, Object3D>
  for (const name of JOINT_NAMES) {
    const joint = new Object3D()
    joint.position.fromArray(JOINTS[name].offset)
    joints[name] = joint
  }
  for (const name of JOINT_NAMES) {
    const parent = JOINTS[name].parent
    ;(parent ? joints[parent] : root).add(joints[name])
  }
  return { root, joints }
}

export function applyPose(skeleton: Skeleton, pose: Pose): void {
  skeleton.root.position.set(pose.x, 0, pose.z)
  skeleton.root.rotation.set(0, pose.yaw, 0)
  for (const name of JOINT_NAMES) skeleton.joints[name].rotation.fromArray(pose.joints[name])
  skeleton.joints.pelvis.position.y = JOINTS.pelvis.offset[1] + pose.lift
  skeleton.root.updateMatrixWorld(true)
}
