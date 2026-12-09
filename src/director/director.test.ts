import { describe, expect, it } from 'vitest'
import { ACTS, actStart, damp, locateAct } from './director'

describe('damp', () => {
  it('converges to the target and is independent of the frame rate', () => {
    let a = 0
    for (let i = 0; i < 60; i++) a = damp(a, 1, 4, 1 / 60)
    let b = 0
    for (let i = 0; i < 20; i++) b = damp(b, 1, 4, 1 / 20)
    expect(a).toBeCloseTo(b, 6)
    expect(damp(0, 1, 4, 10)).toBeCloseTo(1)
  })
})

describe('locateAct', () => {
  it('maps the start and end of the film', () => {
    expect(locateAct(0)).toEqual({ act: 0, local: 0 })
    const end = locateAct(1)
    expect(end.act).toBe(ACTS.length - 1)
    expect(end.local).toBeCloseTo(1)
  })
  it('starts every act where the previous one ends', () => {
    let start = 0
    ACTS.forEach((act, i) => {
      expect(actStart(i)).toBeCloseTo(start)
      start += act.screens / ACTS.reduce((n, a) => n + a.screens, 0)
    })
  })
})
