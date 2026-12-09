import { describe, expect, it } from 'vitest'
import { fitFov, REFERENCE_ASPECT } from './lens'

describe('fitFov', () => {
  it('keeps the shot as framed on wide screens', () => {
    expect(fitFov(24, REFERENCE_ASPECT)).toBe(24)
    expect(fitFov(24, 2.4)).toBe(24)
  })
  it('opens the lens on narrower screens so the horizontal framing stays the same', () => {
    const portrait = fitFov(24, 9 / 19.5)
    expect(portrait).toBeGreaterThan(60)
    const halfW = (fov: number, aspect: number) => Math.atan(Math.tan((fov * Math.PI) / 360) * aspect)
    expect(halfW(fitFov(24, 1.2), 1.2)).toBeCloseTo(halfW(24, REFERENCE_ASPECT))
  })
  it('caps the lens at 90°', () => {
    expect(fitFov(60, 0.3)).toBe(90)
  })
})
