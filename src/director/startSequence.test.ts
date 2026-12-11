import { beforeEach, describe, expect, it } from 'vitest'
import { filmClock } from './film'
import { callLightsOut, LIGHT_COUNT, procedure, resetStart, START, startState, switchOnLights } from './startSequence'

describe('startState', () => {
  it('waits with every light off until the visitor asks', () => {
    expect(startState({ firstLight: null, out: null }, 100)).toEqual({ lit: 0, out: false, phase: 'waiting' })
  })

  it('lights the five lights one per second, never more', () => {
    const p = { firstLight: 10, out: null }
    expect(startState(p, 9.9)).toMatchObject({ lit: 0, phase: 'lighting' })
    let previous = 0
    for (let t = 10; t < 20; t += 0.05) {
      const { lit } = startState(p, t)
      expect(lit - previous).toBeGreaterThanOrEqual(0)
      expect(lit - previous).toBeLessThanOrEqual(1)
      previous = lit
    }
    expect(previous).toBe(LIGHT_COUNT)
    expect(startState(p, 10 + 2.5 * START.gap).lit).toBe(3)
  })

  it('arms lights out only once the fifth light has been on for a moment', () => {
    const p = { firstLight: 0, out: null }
    const fifth = (LIGHT_COUNT - 1) * START.gap
    expect(startState(p, fifth).phase).toBe('lighting')
    expect(startState(p, fifth + START.hold)).toMatchObject({ lit: LIGHT_COUNT, phase: 'armed' })
  })

  it('turns every light off at once at the start', () => {
    const p = { firstLight: 0, out: 6 }
    expect(startState(p, 5.99).lit).toBe(LIGHT_COUNT)
    expect(startState(p, 6)).toEqual({ lit: 0, out: true, phase: 'out' })
  })
})

describe('the visitor as race director', () => {
  beforeEach(() => {
    filmClock.time = 30
    resetStart()
  })

  it('cannot call lights out before the five lights are on', () => {
    expect(callLightsOut()).toBe(false)
    switchOnLights()
    filmClock.time += 2
    expect(callLightsOut()).toBe(false)
    expect(procedure.out).toBeNull()
  })

  it('starts the race when the five lights are on', () => {
    switchOnLights(0.5)
    expect(procedure.firstLight).toBe(30.5)
    filmClock.time = 30.5 + (LIGHT_COUNT - 1) * START.gap + START.hold + 0.4
    expect(callLightsOut()).toBe(true)
    expect(startState(procedure, filmClock.time).out).toBe(true)
  })

  it('ignores a second request for the lights', () => {
    switchOnLights()
    filmClock.time = 35
    switchOnLights()
    expect(procedure.firstLight).toBe(30)
  })
})
