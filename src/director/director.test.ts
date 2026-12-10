import { describe, expect, it } from 'vitest'
import { ACTS, actLocal, actStart, captionAt, damp, globalProgress, locateAct } from './director'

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

describe('globalProgress', () => {
  it('is the inverse of locateAct inside an act', () => {
    for (const local of [0, 0.25, 0.5, 0.99]) {
      expect(locateAct(globalProgress(0, local)).local).toBeCloseTo(local)
    }
  })
  it('clamps the local value', () => {
    expect(globalProgress(0, -1)).toBe(globalProgress(0, 0))
    expect(globalProgress(0, 2)).toBe(globalProgress(0, 1))
  })
})

describe('actLocal', () => {
  it('matches locateAct inside the act and clamps outside it', () => {
    const inside = globalProgress(1, 0.4)
    expect(actLocal(1, inside)).toBeCloseTo(locateAct(inside).local)
    expect(actLocal(1, 0)).toBe(0)
    expect(actLocal(0, 1)).toBe(1)
  })
})

describe('captionAt', () => {
  const captions = [
    { from: 0.1, to: 0.2, index: '01', title: 'a', body: '' },
    { from: 0.3, to: 0.4, index: '02', title: 'b', body: '' },
  ]
  it('finds the caption covering a point, or -1 between captions', () => {
    expect(captionAt(captions, 0.15)).toBe(0)
    expect(captionAt(captions, 0.35)).toBe(1)
    expect(captionAt(captions, 0.25)).toBe(-1)
  })
})
