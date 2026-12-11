import { describe, expect, it } from 'vitest'
import { ACTS, FILM } from '../../director/director'
import { RACE_ACTS, raceActOf } from './acts'
import { frameShot, newCameraFrame, shotAt } from './raceCamera'
import { newSample, sampleCar, simulate } from './sim'

describe('race acts', () => {
  it('are Acts III to VII, in film order', () => {
    expect(RACE_ACTS.map((r) => r.act)).toEqual([2, 3, 4, 5, 6])
    expect(ACTS).toHaveLength(FILM.length)
    expect(raceActOf(1)).toBeUndefined()
    expect(raceActOf(4)?.lap).toBe(42)
  })

  it.each(RACE_ACTS.map((r) => [r.act, r] as const))('act %i: shots in order, captions in order', (_, race) => {
    race.shots.forEach((shot, i) => {
      expect(shot.car).toBeLessThan(race.scenario.cars.length)
      expect(shot.at).toBeLessThan(race.scenario.duration)
      if (i > 0) expect(shot.at).toBeGreaterThan(race.shots[i - 1]!.at)
    })
    expect(race.shots[0]!.at).toBe(0)
    race.captions.forEach((c, i) => {
      expect(c.from).toBeGreaterThanOrEqual(0)
      expect(c.to).toBeLessThanOrEqual(1)
      expect(c.from).toBeLessThan(c.to)
      if (i > 0) expect(c.from).toBeGreaterThan(race.captions[i - 1]!.to)
    })
  })

  it.each(RACE_ACTS.map((r) => [r.act, r] as const))('act %i: every frame of every shot is a usable camera', (_, race) => {
    const rec = simulate(race.scenario)
    const cars = race.scenario.cars.map(() => newSample())
    const frame = newCameraFrame()
    for (let t = 0; t <= race.scenario.duration; t += 0.1) {
      cars.forEach((c, i) => sampleCar(rec, i, t, c))
      const { index, local } = shotAt(race.shots, t, race.scenario.duration)
      frameShot(race.shots[index]!, local, t, cars, frame)
      expect(Number.isFinite(frame.position.x + frame.position.y + frame.position.z)).toBe(true)
      expect(frame.position.distanceTo(frame.target)).toBeGreaterThan(1)
      expect(frame.fov).toBeGreaterThan(5)
      expect(frame.fov).toBeLessThan(70)
    }
  })
})
