import { Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { crouchAtTyres, kneelAtWheel, seatedAtDesk, standAndTalk, walkBackAndForth, type Activity } from './activities'
import { CAST } from './cast'
import { applyPose, buildSkeleton, createPose, type JointName } from './skeleton'

const skeleton = buildSkeleton()
const pose = createPose()
const v = new Vector3()

function posed(activity: Activity, t: number) {
  activity(pose, t)
  applyPose(skeleton, pose)
  return (joint: JointName) => skeleton.joints[joint].getWorldPosition(v).clone()
}

const spot = { x: 0, z: 0, yaw: 0, seed: 1 }
const TIMES = [0, 0.7, 2.3, 4.1, 8.8, 13.4]

describe('crew skeleton', () => {
  it('stands about 1.75 m tall with its feet on the floor', () => {
    const at = posed(standAndTalk({ ...spot, talking: false }), 0)
    // Head joint at eye level, top of the cap about 0.22 m above it.
    expect(at('head').y + 0.22).toBeGreaterThan(1.7)
    expect(at('head').y + 0.22).toBeLessThan(1.85)
    expect(at('ankleL').y).toBeGreaterThan(0.03)
    expect(at('ankleL').y).toBeLessThan(0.12)
  })

  it('never pushes a foot or a knee through the floor', () => {
    const activities = [seatedAtDesk(spot), kneelAtWheel(spot), crouchAtTyres(spot), standAndTalk({ ...spot, talking: true })]
    for (const activity of activities) {
      for (const t of TIMES) {
        const at = posed(activity, t)
        for (const joint of ['ankleL', 'ankleR', 'kneeL', 'kneeR'] as const) expect(at(joint).y).toBeGreaterThan(-0.03)
      }
    }
  })

  it('sits at chair height', () => {
    const at = posed(seatedAtDesk(spot), 1)
    expect(at('hipL').y).toBeGreaterThan(0.44)
    expect(at('hipL').y).toBeLessThan(0.56)
  })

  it('kneels on one knee', () => {
    const at = posed(kneelAtWheel(spot), 1)
    expect(at('kneeR').y).toBeLessThan(0.08)
    expect(at('kneeL').y).toBeGreaterThan(0.35)
  })

  it('reaches down to the wheel hub while working', () => {
    // Facing +Z: the hands must be ahead of the body and low, near the hub height.
    const at = posed(kneelAtWheel(spot), 0.3)
    expect(at('wristL').z).toBeGreaterThan(0.2)
    expect(at('wristL').y).toBeLessThan(0.6)
  })
})

describe('walkBackAndForth', () => {
  const walk = { from: -3, to: 3, z: -6, speed: 1.2, pause: 1.5, seed: 0 }
  const activity = walkBackAndForth(walk)

  it('stays on its line', () => {
    for (let t = 0; t < 30; t += 0.1) {
      activity(pose, t)
      expect(pose.x).toBeGreaterThanOrEqual(walk.from - 1e-6)
      expect(pose.x).toBeLessThanOrEqual(walk.to + 1e-6)
      expect(pose.z).toBe(walk.z)
    }
  })

  it('moves and turns without jumps', () => {
    activity(pose, 0)
    let x = pose.x
    let yaw = pose.yaw
    for (let t = 0.02; t < 30; t += 0.02) {
      activity(pose, t)
      expect(Math.abs(pose.x - x)).toBeLessThan(0.05)
      // Yaw may wrap by a full turn between cycles; otherwise it changes smoothly.
      const turn = Math.abs(pose.yaw - yaw) % (Math.PI * 2)
      expect(Math.min(turn, Math.PI * 2 - turn)).toBeLessThan(0.1)
      x = pose.x
      yaw = pose.yaw
    }
  })
})

describe('CAST', () => {
  it('keeps everyone inside the garage, except the pit lane walker', () => {
    expect(CAST.filter((m) => !m.ownTeam).map((m) => m.role)).toEqual(['Another team, walking down the pit lane'])
    const inside = CAST.filter((m) => m.ownTeam)
    for (const member of inside) {
      for (const t of TIMES) {
        member.activity(pose, t)
        expect(Math.abs(pose.x)).toBeLessThan(6.5)
        expect(pose.z).toBeGreaterThan(-8.8)
        expect(pose.z).toBeLessThan(6.5)
      }
    }
  })
})
