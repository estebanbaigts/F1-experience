import { Matrix4, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { createSparkPool, emitSparks, sparkRate, stepSparks, tailOf } from './sparks'
import { LAP } from './track'

/** Average rate over a stretch of track, sparks per second. */
function averageRate(from: number, to: number, v: number): number {
  let sum = 0
  let n = 0
  for (let u = from; u <= to; u += 0.5, n++) sum += sparkRate(u, v)
  return sum / n
}

describe('sparks', () => {
  it('fly at the bottom of Eau Rouge at full speed, not at the hairpin', () => {
    expect(averageRate(930, 975, 80)).toBeGreaterThan(300)
    // La Source: slow, flat.
    expect(averageRate(250, 350, 20)).toBe(0)
    // The same dip at a crawl: the car is not pressed down.
    expect(averageRate(930, 975, 30)).toBe(0)
  })

  it('come in bursts along the track, the same for every car', () => {
    const rates = Array.from({ length: 40 }, (_, k) => sparkRate(930 + k * 1.25, 80))
    expect(rates.some((r) => r === 0)).toBe(true)
    expect(rates.some((r) => r > 0)).toBe(true)
    expect(sparkRate(951, 80)).toBe(sparkRate(951, 80))
  })

  it('are rare over the rest of the lap', () => {
    let sparking = 0
    let total = 0
    for (let u = 0; u < LAP; u += 2, total++) if (sparkRate(u, 88) > 0 && (u < 900 || u > 1000)) sparking++
    expect(sparking / total).toBeLessThan(0.1)
  })

  it('leave from under the car, stay above the ground and die within half a second', () => {
    const pool = createSparkPool(2000)
    const car = new Matrix4().makeTranslation(10, 2, 50)
    const dt = 1 / 60
    for (let f = 0; f < 6; f++) {
      emitSparks(pool, 0, car, 950 + f * 1.3, 80, dt)
      stepSparks(pool, dt)
    }
    expect(pool.count).toBeGreaterThan(0)
    const tail = new Vector3()
    for (let i = 0; i < pool.count; i++) {
      const s = pool.sparks[i]!
      expect(Math.abs(s.position.x - 10)).toBeLessThan(2)
      expect(s.position.y).toBeGreaterThanOrEqual(2 - 1e-9)
      // Slower than the car: its streak reaches forward, back towards the car.
      expect(tailOf(s, tail).z).toBeGreaterThan(s.position.z)
    }
    for (let f = 0; f < 30; f++) stepSparks(pool, dt)
    expect(pool.count).toBe(0)
  })

  it('freeze while the race is paused', () => {
    const pool = createSparkPool(500)
    const car = new Matrix4()
    emitSparks(pool, 0, car, 950, 80, 0)
    expect(pool.count).toBe(0)
    for (let f = 0; f < 20; f++) emitSparks(pool, 0, car, 935 + f * 1.3, 80, 1 / 60)
    const count = pool.count
    expect(count).toBeGreaterThan(0)
    const before = pool.sparks[0]!.position.clone()
    stepSparks(pool, 0)
    expect(pool.count).toBe(count)
    expect(pool.sparks[0]!.position.equals(before)).toBe(true)
  })

  it('never outgrow the pool', () => {
    const pool = createSparkPool(50)
    emitSparks(pool, 0, new Matrix4(), 951, 90, 1)
    expect(pool.count).toBeLessThanOrEqual(50)
  })
})
