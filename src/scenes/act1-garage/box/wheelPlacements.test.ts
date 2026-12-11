import { describe, expect, it } from 'vitest'
import { Vector3, type Matrix4 } from 'three'
import { WHEEL_STACKS } from './layout'
import { wheelPlacements } from './wheelPlacements'

const positionOf = (m: Matrix4) => new Vector3().setFromMatrixPosition(m)

describe('wheelPlacements', () => {
  it('places every wheel of every stack', () => {
    const total = WHEEL_STACKS.reduce((n, s) => n + s.wheels, 0)
    expect(wheelPlacements(0.335)).toHaveLength(total)
  })

  it('stacks the wheels on each other, close to their stack', () => {
    const placements = wheelPlacements(0.3, [{ x: 2, z: -1, wheels: 3 }])
    placements.forEach((m, k) => {
      const p = positionOf(m)
      expect(p.y).toBeCloseTo(k * 0.3)
      expect(Math.hypot(p.x - 2, p.z + 1)).toBeLessThan(0.02)
    })
  })

  it('keeps the wheels flat and unscaled, each turned differently', () => {
    const placements = wheelPlacements(0.3, [{ x: 0, z: 0, wheels: 4 }])
    const axes = placements.map((m) => new Vector3(0, 1, 0).transformDirection(m))
    for (const axis of axes) expect(axis.y).toBeCloseTo(1)
    const fronts = placements.map((m) => new Vector3(1, 0, 0).transformDirection(m))
    for (let k = 1; k < fronts.length; k++) expect(fronts[k]!.dot(fronts[k - 1]!)).toBeLessThan(0.99)
    for (const m of placements) expect(m.determinant()).toBeCloseTo(1)
  })
})
