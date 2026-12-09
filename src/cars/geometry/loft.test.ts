import { describe, expect, it } from 'vitest'
import { interpolateSections, loft, sectionPoint, type Section } from './loft'

const box: Section[] = [
  { z: 1, halfWidth: 0.5, top: 1, bottom: 0 },
  { z: 0, halfWidth: 0.5, top: 1, bottom: 0 },
  { z: -1, halfWidth: 0.5, top: 1, bottom: 0 },
]

describe('sectionPoint', () => {
  it('reaches the half width at the side and the top/bottom at the poles', () => {
    const s = box[0]!
    const [xr, yr] = sectionPoint(s, 0)
    expect(xr).toBeCloseTo(0.5)
    expect(yr).toBeCloseTo(0.5)
    expect(sectionPoint(s, Math.PI / 2)[1]).toBeCloseTo(1)
    expect(sectionPoint(s, -Math.PI / 2)[1]).toBeCloseTo(0)
  })
  it('narrows the top when pinched', () => {
    const pinched = { ...box[0]!, topPinch: 0.5 }
    const angle = Math.PI / 3
    expect(Math.abs(sectionPoint(pinched, angle)[0])).toBeLessThan(Math.abs(sectionPoint(box[0]!, angle)[0]))
  })
})

describe('interpolateSections', () => {
  it('keeps the original sections and adds smooth steps between them', () => {
    const out = interpolateSections(box, 4)
    expect(out).toHaveLength(9)
    expect(out[0]!.z).toBe(1)
    expect(out[out.length - 1]!.z).toBe(-1)
    expect(out[4]!.halfWidth).toBeCloseTo(0.5)
  })
  it('rejects unordered sections', () => {
    expect(() => interpolateSections([box[2]!, box[0]!], 2)).toThrow()
  })
})

describe('loft', () => {
  it('builds a closed, indexed body and two caps', () => {
    const { body, caps } = loft(box, { radial: 8, perSpan: 2 })
    expect(body.getAttribute('position').count).toBe(5 * 9)
    expect(body.getIndex()!.count).toBe(4 * 8 * 6)
    expect(caps.getAttribute('position').count).toBe(2 * 8 * 3)
    body.computeBoundingBox()
    expect(body.boundingBox!.max.x).toBeCloseTo(0.5)
    expect(body.boundingBox!.max.y).toBeCloseTo(1)
  })
})
