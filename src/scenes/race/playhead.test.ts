import { describe, expect, it } from 'vitest'
import { localAtTime, raceTimeAt } from './playhead'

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
