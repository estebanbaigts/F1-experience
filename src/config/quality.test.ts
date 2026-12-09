import { describe, expect, it } from 'vitest'
import { lowerTier, pickQualityTier } from './quality'

const desktop = { coarsePointer: false, viewportWidth: 1600, hardwareConcurrency: 10 }

describe('pickQualityTier', () => {
  it('gives desktops with many cores the high tier', () => {
    expect(pickQualityTier(desktop)).toBe('high')
  })
  it('drops to low on data saver or very slow networks', () => {
    expect(pickQualityTier({ ...desktop, saveData: true })).toBe('low')
    expect(pickQualityTier({ ...desktop, effectiveType: '2g' })).toBe('low')
  })
  it('treats small touch screens as mobile', () => {
    expect(pickQualityTier({ coarsePointer: true, viewportWidth: 400, hardwareConcurrency: 4 })).toBe('low')
    expect(pickQualityTier({ coarsePointer: true, viewportWidth: 400, hardwareConcurrency: 8 })).toBe('medium')
  })
  it('never goes below low when degrading', () => {
    expect(lowerTier('high')).toBe('medium')
    expect(lowerTier('low')).toBe('low')
  })
})
