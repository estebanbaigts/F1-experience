import { describe, expect, it } from 'vitest'
import { fitFov, PORTRAIT_COVERAGE, REFERENCE_ASPECT } from './lens'

const halfW = (fov: number, aspect: number) => Math.tan((fov * Math.PI) / 360) * aspect

describe('fitFov', () => {
  it('keeps the shot as framed on wide screens', () => {
    expect(fitFov(24, REFERENCE_ASPECT)).toBe(24)
    expect(fitFov(24, 2.4)).toBe(24)
  })

  it('keeps the horizontal framing down to a square screen', () => {
    expect(halfW(fitFov(24, 1.2), 1.2)).toBeCloseTo(halfW(24, REFERENCE_ASPECT))
    expect(halfW(fitFov(24, 1), 1)).toBeCloseTo(halfW(24, REFERENCE_ASPECT))
  })

  it('crops the sides on a phone held upright, but still opens the lens', () => {
    const aspect = 9 / 19.5
    const fov = fitFov(24, aspect)
    expect(fov).toBeGreaterThan(40)
    const kept = halfW(fov, aspect) / halfW(24, REFERENCE_ASPECT)
    expect(kept).toBeGreaterThan(PORTRAIT_COVERAGE)
    expect(kept).toBeLessThan(0.65)
  })

  it('caps the lens at 90°', () => {
    expect(fitFov(80, 0.3)).toBe(90)
  })
})
