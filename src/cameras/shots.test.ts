import { describe, expect, it } from 'vitest'
import { CameraPath, createPose, type Shot } from './shots'

const shots: Shot[] = [
  { at: 0, position: [0, 0, 10], target: [0, 0, 0], fov: 20 },
  { at: 0.5, position: [10, 0, 0], target: [0, 1, 0], fov: 30 },
  { at: 1, position: [0, 0, -10], target: [0, 0, 0], fov: 40 },
]

describe('CameraPath', () => {
  const path = new CameraPath(shots)

  it('passes exactly through every key', () => {
    for (const s of shots) {
      const pose = path.sample(s.at, createPose())
      expect(pose.position.toArray().map((v) => +v.toFixed(5))).toEqual([...s.position])
      expect(pose.fov).toBeCloseTo(s.fov)
    }
  })

  it('clamps outside the act', () => {
    expect(path.sample(-1, createPose()).fov).toBeCloseTo(20)
    expect(path.sample(2, createPose()).fov).toBeCloseTo(40)
  })

  it('moves continuously: small steps in time give small steps in space', () => {
    const a = createPose()
    const b = createPose()
    for (let t = 0; t < 1; t += 0.01) {
      path.sample(t, a)
      path.sample(t + 0.01, b)
      expect(a.position.distanceTo(b.position)).toBeLessThan(0.6)
    }
  })

  it('rejects unordered shots', () => {
    expect(() => new CameraPath([shots[1]!, shots[0]!])).toThrow()
  })
})
