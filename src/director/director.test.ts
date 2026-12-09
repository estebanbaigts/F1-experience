import { describe, expect, it } from 'vitest'
import { damp, locateAct } from './director'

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
    expect(locateAct(1).local).toBeCloseTo(1)
  })
})
