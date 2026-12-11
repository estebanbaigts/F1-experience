import { describe, expect, it } from 'vitest'
import { drawRace } from './draw'
import { lapScenario, OVERTAKE_ZONES, timeAt } from './lap'
import { CAR, keyed, simulate, type Recording } from './sim'
import { LAP, roomAt } from './track'

/** Twelve races, from twelve draws: every rule must hold whatever the draw. */
const SEEDS = [1, 2, 3, 42, 777, 2026, 31337, 123456, 99999, 424242, 5150, 8675309]
const races = SEEDS.map((seed) => {
  const draw = drawRace(seed)
  const scenario = lapScenario(draw)
  return { seed, draw, scenario, rec: simulate(scenario) }
})

/** Car indices in the order they cross the line. */
const finishOrder = (rec: Recording) =>
  rec.u
    .map((_, i) => ({ i, t: timeAt(rec, i, LAP) }))
    .sort((a, b) => a.t - b.t)
    .map((c) => c.i)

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
    const again = simulate(races[0]!.scenario)
    expect(Array.from(again.u[3]!)).toEqual(Array.from(races[0]!.rec.u[3]!))
    expect(Array.from(again.d[5]!)).toEqual(Array.from(races[0]!.rec.d[5]!))
  })

  it.each(races.map((r) => [r.seed, r] as const))('race %i: cars never touch, stay on the track, move forward', (_, { rec }) => {
    const n = rec.u.length
    for (let f = 0; f < rec.frames; f++) {
      for (let i = 0; i < n; i++) {
        const u = rec.u[i]![f]!
        const d = rec.d[i]![f]!
        const v = rec.v[i]![f]!
        const room = roomAt(u)
        expect(d).toBeLessThanOrEqual(room.left - CAR.width / 2 + 1e-6)
        expect(-d).toBeLessThanOrEqual(room.right - CAR.width / 2 + 1e-6)
        expect(v).toBeGreaterThanOrEqual(0)
        expect(v * 3.6).toBeLessThan(360)
        if (f > 0) expect(u).toBeGreaterThanOrEqual(rec.u[i]![f - 1]! - 1e-9)
        if (f > 0) expect(Math.abs(d - rec.d[i]![f - 1]!), `car ${i} jumps sideways at frame ${f}`).toBeLessThan(0.6)
        for (let j = i + 1; j < n; j++) {
          // Side by side where the track pinches, the gap can close to a couple of centimetres.
          const apart = Math.abs(u - rec.u[j]![f]!) >= CAR.length - 0.01 || Math.abs(d - rec.d[j]![f]!) >= CAR.width - 0.02
          expect(apart, `cars ${i} and ${j} at frame ${f}`).toBe(true)
        }
      }
    }
  })

  it.each(races.map((r) => [r.seed, r] as const))('race %i: the whole field finishes the lap at race pace', (_, { rec }) => {
    const times = rec.u.map((_, i) => timeAt(rec, i, LAP))
    // A standing start and a lap at race pace (about 1:44): a little under two minutes.
    for (const t of times) {
      expect(t).toBeGreaterThan(100)
      expect(t).toBeLessThan(125)
    }
  })

  it.each(races.map((r) => [r.seed, r] as const))('race %i: Overtake Mode only on its straights', (_, { rec }) => {
    for (let i = 0; i < rec.u.length; i++) {
      for (let f = 1; f < rec.frames; f++) {
        if (rec.overtake[i]![f]! < 0.5) continue
        const u = rec.u[i]![f]!
        expect(OVERTAKE_ZONES.some((z) => u >= z.from - 2 && u <= z.to + 2)).toBe(true)
      }
    }
  })

  it('is a race: the pole sitter does not always win, and places change', () => {
    const orders = races.map((r) => finishOrder(r.rec))
    const poleWins = orders.filter((o) => o[0] === 0).length
    const changed = orders.filter((o) => o.some((car, place) => car !== place)).length
    expect(poleWins).toBeLessThan(races.length)
    expect(poleWins).toBeGreaterThan(0)
    expect(changed).toBeGreaterThanOrEqual(races.length / 2)
  })

  it('gives Overtake Mode to cars that close up on the Kemmel straight', () => {
    const kemmel = OVERTAKE_ZONES[0]!
    const used = races.some(({ rec }) =>
      rec.u.some((track, i) => {
        for (let f = 0; f < rec.frames; f++) if (track[f]! > kemmel.from && track[f]! < kemmel.to && rec.overtake[i]![f]! > 0.5) return true
        return false
      }),
    )
    expect(used).toBe(true)
  })
})
