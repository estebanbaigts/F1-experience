import { describe, expect, it } from 'vitest'
import { formatClock, formatCountdown } from './format'

describe('formatClock', () => {
  it('pads hours, minutes and seconds', () => {
    expect(formatClock(new Date(2026, 2, 8, 7, 4, 9))).toBe('07:04:09')
  })
})

describe('formatCountdown', () => {
  it('shows minutes and seconds under an hour', () => {
    expect(formatCountdown(23 * 60 + 59)).toBe('−23:59')
  })

  it('rounds partial seconds up, so the start shows only at zero', () => {
    expect(formatCountdown(0.2)).toBe('−00:01')
  })

  it('adds hours past sixty minutes', () => {
    expect(formatCountdown(3723)).toBe('−1:02:03')
  })

  it('never goes negative', () => {
    expect(formatCountdown(-5)).toBe('−00:00')
  })
})
