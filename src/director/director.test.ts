import { describe, expect, it } from 'vitest'
import { ACTS, captionAt, damp } from './director'
import { L } from '../i18n/lang'
import { filmClock, filmStore, goToAct, nextAct, setPaused, tickFilm } from './film'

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

describe('captionAt', () => {
  const captions = [
    { from: 0.1, to: 0.2, index: '01', title: L('a'), body: L('') },
    { from: 0.3, to: 0.4, index: '02', title: L('b'), body: L('') },
  ]
  it('finds the caption covering a point, or -1 between captions', () => {
    expect(captionAt(captions, 0.15)).toBe(0)
    expect(captionAt(captions, 0.35)).toBe(1)
    expect(captionAt(captions, 0.25)).toBe(-1)
  })
})

describe('film clock', () => {
  it('runs in real time and stops while paused', () => {
    goToAct(2)
    tickFilm(0.5)
    tickFilm(0.25)
    expect(filmClock.time).toBeCloseTo(0.75)
    setPaused(true)
    tickFilm(1)
    expect(filmClock.time).toBeCloseTo(0.75)
    setPaused(false)
    tickFilm(0.25)
    expect(filmClock.time).toBeCloseTo(1)
  })

  it('opens each act on its own clock, and can open it part way', () => {
    goToAct(1)
    tickFilm(3)
    goToAct(2, 1.5)
    expect(filmStore.get().act).toBe(2)
    expect(filmClock.time).toBe(1.5)
  })

  it('plays the acts in order, then ends', () => {
    goToAct(ACTS.length - 2)
    nextAct()
    expect(filmStore.get()).toMatchObject({ act: ACTS.length - 1, ended: false })
    nextAct()
    expect(filmStore.get()).toMatchObject({ act: ACTS.length - 1, ended: true })
    goToAct(0)
    expect(filmStore.get()).toMatchObject({ act: 0, ended: false, paused: false })
  })

  it('never opens an act that does not exist', () => {
    goToAct(99)
    expect(filmStore.get().act).toBe(ACTS.length - 1)
    goToAct(-3)
    expect(filmStore.get().act).toBe(0)
  })
})
