import { describe, expect, it } from 'vitest'
import { localAtTime, raceTimeAt, stepPlayhead } from './playhead'

const timeline = { duration: 12, lead: 0.1, tail: 0.2 }

describe('race timeline', () => {
  it('holds still before and after the race', () => {
    expect(raceTimeAt(timeline, 0)).toBe(0)
    expect(raceTimeAt(timeline, 0.1)).toBe(0)
    expect(raceTimeAt(timeline, 0.8)).toBe(12)
    expect(raceTimeAt(timeline, 1)).toBe(12)
  })

  it('inverts', () => {
    for (const t of [0, 2.5, 6, 11.9]) expect(raceTimeAt(timeline, localAtTime(timeline, t))).toBeCloseTo(t)
  })
})

describe('playhead', () => {
  it('runs at real time a third of a second behind its target, faster further away', () => {
    expect(stepPlayhead(0, 1 / 3, 0.01)).toBeCloseTo(0.01)
    expect(stepPlayhead(0, 10, 0.01)).toBeCloseTo(0.03)
    expect(stepPlayhead(10, 0, 0.01)).toBeCloseTo(9.97)
  })

  it('never overshoots, and settles on the target', () => {
    let t = 0
    for (let i = 0; i < 600; i++) {
      t = stepPlayhead(t, 2, 1 / 60)
      expect(t).toBeLessThanOrEqual(2)
    }
    expect(t).toBe(2)
    expect(stepPlayhead(1.99999, 2, 1)).toBe(2)
  })
})
