import { describe, expect, it } from 'vitest'
import { LIGHT_COUNT, START, startState } from './startSequence'

describe('startState', () => {
  it('counts down to the first light, with no light on', () => {
    expect(startState(0)).toEqual({ lit: 0, out: false, countdown: START.countdown })
    const half = startState(START.lightsOn[0] / 2)
    expect(half.lit).toBe(0)
    expect(half.countdown).toBe(Math.ceil(START.countdown / 2))
    expect(startState(START.lightsOn[0]).countdown).toBe(0)
  })

  it('lights the five lights one after another, never more', () => {
    let previous = 0
    for (let local = 0; local < START.lightsOut; local += 0.005) {
      const { lit } = startState(local)
      expect(lit - previous).toBeGreaterThanOrEqual(0)
      expect(lit - previous).toBeLessThanOrEqual(1)
      previous = lit
    }
    expect(previous).toBe(LIGHT_COUNT)
  })

  it('turns every light off at once at the start', () => {
    expect(startState(START.lightsOut - 0.001).lit).toBe(LIGHT_COUNT)
    expect(startState(START.lightsOut)).toMatchObject({ lit: 0, out: true })
    expect(startState(1)).toMatchObject({ lit: 0, out: true })
  })

  it('holds all five lights before the lights go out', () => {
    const last = START.lightsOn[LIGHT_COUNT - 1]!
    expect(START.lightsOut - last).toBeGreaterThan(0.05)
  })
})
