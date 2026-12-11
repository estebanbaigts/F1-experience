import { describe, expect, it } from 'vitest'
import { RACE_ACTS } from './acts'
import { ACT3 } from './acts/act3'
import { ACT5 } from './acts/act5'
import { ACT6 } from './acts/act6'
import { ACT7 } from './acts/act7'
import { CAR, keyed, simulate, timeGap, type Recording } from './sim'
import { LAP, roomAt } from './track'

const recordings = new Map(RACE_ACTS.map((race) => [race, simulate(race.scenario)]))
const rec = (race: (typeof RACE_ACTS)[number]): Recording => recordings.get(race)!

/** Index of the car furthest along at a frame. */
function leaderAt(r: Recording, frame: number): number {
  let best = 0
  r.u.forEach((u, i) => {
    if (u[frame]! > r.u[best]![frame]!) best = i
  })
  return best
}

describe('keyed', () => {
  it('holds the end values and eases in between', () => {
    const keys = [
      [0, 1],
      [10, 3],
    ] as const
    expect(keyed(keys, -5, 0)).toBe(1)
    expect(keyed(keys, 50, 0)).toBe(3)
    expect(keyed(keys, 5, 0)).toBeCloseTo(2)
    expect(keyed(undefined, 5, 7)).toBe(7)
  })
})

describe('race simulation', () => {
  it('is deterministic', () => {
    const again = simulate(ACT3.scenario)
    expect(Array.from(again.u[0]!)).toEqual(Array.from(rec(ACT3).u[0]!))
  })

  it.each(RACE_ACTS.map((r) => [r.act, r] as const))('act %i: cars never touch, stay on the track, move forward', (_, race) => {
    const r = rec(race)
    const n = race.scenario.cars.length
    for (let f = 0; f < r.frames; f++) {
      for (let i = 0; i < n; i++) {
        const u = r.u[i]![f]!
        const d = r.d[i]![f]!
        const v = r.v[i]![f]!
        const room = roomAt(u)
        expect(d).toBeLessThanOrEqual(room.left - CAR.width / 2 + 1e-6)
        expect(-d).toBeLessThanOrEqual(room.right - CAR.width / 2 + 1e-6)
        expect(v).toBeGreaterThanOrEqual(0)
        expect(v * 3.6).toBeLessThan(360)
        if (f > 0) expect(u).toBeGreaterThanOrEqual(r.u[i]![f - 1]! - 1e-9)
        for (let j = i + 1; j < n; j++) {
          const apart = Math.abs(u - r.u[j]![f]!) >= CAR.length - 0.01 || Math.abs(d - r.d[j]![f]!) >= CAR.width
          expect(apart, `cars ${i} and ${j} at frame ${f}`).toBe(true)
        }
      }
    }
  })

  it('act III: the pole sitter leads at La Source and out of it', () => {
    const r = rec(ACT3)
    expect(leaderAt(r, r.frames - 1)).toBe(0)
    // The caption quotes the leader's speed at the hairpin: under 60 km/h.
    let slowest = Infinity
    for (let f = 0; f < r.frames; f++) if (r.u[0]![f]! > 200 && r.u[0]![f]! < 300) slowest = Math.min(slowest, r.v[0]![f]! * 3.6)
    expect(slowest).toBeGreaterThan(50)
    expect(slowest).toBeLessThan(60)
  })

  it('act V: the Red Bull passes on the Kemmel straight, before Les Combes', () => {
    const r = rec(ACT5)
    expect(leaderAt(r, 0)).toBe(0)
    expect(leaderAt(r, r.frames - 1)).toBe(1)
    const passed = Array.from({ length: r.frames }, (_, f) => f).find((f) => leaderAt(r, f) === 1)!
    expect(r.u[1]![passed]!).toBeLessThan(2240)
  })

  it('act VI: the Mercedes takes the lead back at the Bus Stop', () => {
    const r = rec(ACT6)
    expect(leaderAt(r, 0)).toBe(0)
    expect(leaderAt(r, r.frames - 1)).toBe(1)
    const passed = Array.from({ length: r.frames }, (_, f) => f).find((f) => leaderAt(r, f) === 1)!
    expect(r.u[1]![passed]!).toBeGreaterThan(6500)
  })

  it('act VII: the Mercedes wins by less than a tenth', () => {
    const r = rec(ACT7)
    const line = ACT7.finish!
    expect(line).toBeCloseTo(LAP)
    const crossing = Array.from({ length: r.frames }, (_, f) => f).find((f) => r.u[0]![f]! >= line)!
    expect(r.u[1]![crossing]!).toBeLessThan(line)
    const gap = timeGap(r, 0, 1, crossing / r.rate)
    expect(gap).toBeGreaterThan(0)
    expect(gap).toBeLessThan(0.1)
  })
})
