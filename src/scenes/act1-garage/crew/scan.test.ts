import { Bone, Object3D, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { createScanRig, poseScan } from './scan'
import { createPose } from './skeleton'

/**
 * A small stand-in for the scanned characters' rig: T-pose arms, legs slightly apart, a pelvis
 * off-centre, and a collarbone whose local axes are turned, as in the real rigs.
 */
function character(root = new Object3D()) {
  const top = new Object3D()
  top.name = 'RootNode'
  root.add(top)
  const bone = (name: string, parent: Object3D, x: number, y: number, z: number) => {
    const b = new Bone()
    b.name = name
    b.position.set(x, y, z)
    parent.add(b)
    return b
  }
  const hip = bone('hip_02', top, 0.03, 0.95, -0.05)
  const spine = bone('rp_test_spine_01_03', hip, 0, 0.1, 0)
  bone('head_07', bone('neck_06', spine, 0, 0.45, 0), 0, 0.08, 0)
  // Collarbone turned a quarter around Y: its local +Z points along the world's +X.
  const collar = bone('shoulder_l_023', spine, 0.04, 0.4, 0)
  collar.rotation.y = Math.PI / 2
  const armL = bone('upperarm_l_024', collar, 0, 0, 0.13)
  bone('hand_l_026', bone('lowerarm_l_025', armL, 0, 0, 0.28), 0, 0, 0.25)
  const armR = bone('upperarm_r_049', spine, -0.17, 0.4, 0)
  bone('hand_r_051', bone('lowerarm_r_050', armR, -0.28, 0, 0), -0.25, 0, 0)
  for (const [side, x] of [['l', 0.09], ['r', -0.09]] as const) {
    const thigh = bone(`upperleg_${side}_074`, hip, x, -0.02, 0)
    bone(`foot_${side}_076`, bone(`lowerleg_${side}_075`, thigh, x * 0.2, -0.43, 0.01), 0, -0.42, 0)
  }
  const bones: Bone[] = []
  root.traverse((o) => {
    if (o instanceof Bone) bones.push(o)
  })
  const rig = createScanRig(root, bones)
  const at = (name: string) => {
    root.updateMatrixWorld(true)
    const b = bones.find((o) => o.name === name)!
    return root.worldToLocal(b.getWorldPosition(new Vector3()))
  }
  return { rig, at }
}

describe('scanned crew rig', () => {
  it('stands with its arms hanging and its legs straight, pelvis centred', () => {
    const { rig, at } = character()
    poseScan(rig, createPose())
    for (const side of ['l', 'r']) {
      const shoulder = at(`upperarm_${side}_${side === 'l' ? '024' : '049'}`)
      const hand = at(`hand_${side}_${side === 'l' ? '026' : '051'}`)
      expect(hand.x).toBeCloseTo(shoulder.x, 5)
      expect(hand.z).toBeCloseTo(shoulder.z, 5)
      expect(shoulder.y - hand.y).toBeCloseTo(0.53, 5)
      const foot = at(`foot_${side}_076`)
      expect(foot.x).toBeCloseTo(at(`upperleg_${side}_074`).x, 5)
    }
    const pelvis = at('hip_02')
    expect(pelvis.x).toBeCloseTo(0, 6)
    expect(pelvis.y).toBeCloseTo(0.95, 6)
    expect(pelvis.z).toBeCloseTo(0, 6)
  })

  it('raises an arm forward like the crew skeleton', () => {
    const { rig, at } = character()
    const pose = createPose()
    pose.joints.shoulderL = [-Math.PI / 2, 0, 0]
    poseScan(rig, pose)
    const hand = at('hand_l_026')
    expect(hand.z - at('upperarm_l_024').z).toBeCloseTo(0.53, 4)
    expect(hand.y).toBeCloseTo(at('upperarm_l_024').y, 4)
  })

  it('folds the shin backwards at the knee', () => {
    const { rig, at } = character()
    const pose = createPose()
    pose.joints.kneeR = [Math.PI / 2, 0, 0]
    poseScan(rig, pose)
    expect(at('foot_r_076').z - at('lowerleg_r_075').z).toBeLessThan(-0.4)
    expect(at('foot_r_076').y).toBeCloseTo(at('lowerleg_r_075').y, 4)
  })

  it('sinks the pelvis in proportion to its own legs', () => {
    const { rig, at } = character()
    const pose = createPose()
    pose.lift = -0.47
    poseScan(rig, pose)
    expect(at('hip_02').y).toBeCloseTo(0.95 * (0.47 / 0.94), 5)
  })

  it('works in its own space, wherever the character stands', () => {
    const root = new Object3D()
    root.position.set(3, 0.2, -4)
    root.rotation.y = 1.1
    root.scale.setScalar(0.01)
    const { rig, at } = character(root)
    poseScan(rig, createPose())
    expect(at('hand_l_026').x).toBeCloseTo(at('upperarm_l_024').x, 5)
    expect(at('hip_02').y).toBeCloseTo(0.95, 5)
  })
})
