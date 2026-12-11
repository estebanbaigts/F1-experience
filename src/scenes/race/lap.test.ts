import { describe, expect, it } from 'vitest'
import { GRID } from '../act2-grid/config'
import { chooseTeam, drawRace, GRID_SIZE, newSeed, RACE_TEAMS, raceDrawStore, redraw } from './draw'
import { buildLap, CORNERS, timeAt } from './lap'
import { frameShot, newCameraFrame, shotAt } from './raceCamera'
import { newSample, sampleCar } from './sim'
import { LAP } from './track'

describe('the draw', () => {
  it('gives the same race for the same seed, another for another seed', () => {
    expect(drawRace(7).grid).toEqual(drawRace(7).grid)
    const grids = new Set([1, 2, 3, 4, 5, 6].map((seed) => drawRace(seed).grid.map((c) => c.team).join()))
    expect(grids.size).toBeGreaterThan(3)
  })

  it('fills the grid with two cars of each team, with reaction times of real starts', () => {
    expect(GRID_SIZE).toBe(GRID.slots.length)
    for (const seed of [11, 22, 33]) {
      const { grid, garage } = drawRace(seed)
      expect(grid).toHaveLength(GRID_SIZE)
      for (const team of RACE_TEAMS) expect(grid.filter((c) => c.team === team)).toHaveLength(2)
      for (const car of grid) {
        expect(car.reaction).toBeGreaterThanOrEqual(0.16)
        expect(car.reaction).toBeLessThanOrEqual(0.32)
        expect(Math.abs(car.power - 1)).toBeLessThan(0.05)
        expect(Math.abs(car.pace - 1)).toBeLessThan(0.02)
      }
      expect(RACE_TEAMS).toContain(garage)
    }
  })

  it('does not always put the same team on pole', () => {
    const poles = new Set(Array.from({ length: 20 }, (_, i) => drawRace(i + 1).grid[0]!.team))
    expect(poles.size).toBeGreaterThan(2)
  })

  it('lets the visitor pick one of the four cars, and keeps their pick for a new race', () => {
    for (const team of RACE_TEAMS) {
      chooseTeam(team)
      expect(raceDrawStore.get().team).toBe(team)
    }
    chooseTeam('mclaren')
    expect(raceDrawStore.get().team).toBe(RACE_TEAMS[RACE_TEAMS.length - 1])
    const seed = raceDrawStore.get().draw.seed
    redraw()
    expect(raceDrawStore.get().draw.seed).not.toBe(seed)
    expect(raceDrawStore.get().team).toBe(RACE_TEAMS[RACE_TEAMS.length - 1])
  })

  it('replays the race asked for in the address', () => {
    expect(newSeed('?course=123')).toBe(123)
    expect(newSeed('?course=abc')).toBeGreaterThan(0)
    expect(newSeed('')).toBeGreaterThan(0)
  })
})

describe('the lap', () => {
  const laps = [
    { seed: 3, team: 'ferrari' },
    { seed: 42, team: 'audi' },
    { seed: 2026, team: 'red-bull' },
    { seed: 99, team: 'mercedes' },
  ].map(({ seed, team }) => ({ seed, team, draw: drawRace(seed), ...buildLap(drawRace(seed), team) }))

  it.each(laps.map((l) => [l.seed, l] as const))('race %i: the director follows the visitor’s car to the flag', (_, { race, draw, team, recording }) => {
    expect(draw.grid[race.hero]!.team).toBe(team)
    expect(race.shots[0]!.at).toBe(0)
    race.shots.forEach((shot, i) => {
      expect(shot.car).toBe(race.hero)
      expect(shot.at).toBeLessThan(race.scenario.duration)
      if (i > 0) expect(shot.at - race.shots[i - 1]!.at).toBeGreaterThanOrEqual(1.8)
    })
    // The visitor's car crosses the line before the film ends.
    expect(timeAt(recording, race.hero, LAP)).toBeLessThan(race.scenario.duration)
    expect(race.finish).toBe(LAP)
  })

  it.each(laps.map((l) => [l.seed, l] as const))('race %i: one short caption per corner, in order', (_, { race }) => {
    expect(race.captions.length).toBeGreaterThanOrEqual(CORNERS.length - 2)
    race.captions.forEach((c, i) => {
      expect(c.from).toBeGreaterThanOrEqual(0)
      expect(c.to).toBeLessThanOrEqual(1)
      expect(c.from).toBeLessThan(c.to)
      expect(c.body.en).toBe('')
      if (i > 0) expect(c.from).toBeGreaterThan(race.captions[i - 1]!.to)
    })
  })

  it.each(laps.map((l) => [l.seed, l] as const))('race %i: every frame of every shot is a usable camera', (_, { race, recording }) => {
    const cars = race.scenario.cars.map(() => newSample())
    const frame = newCameraFrame()
    for (let t = 0; t <= race.scenario.duration; t += 0.1) {
      cars.forEach((c, i) => sampleCar(recording, i, t, c))
      const { index, local } = shotAt(race.shots, t, race.scenario.duration)
      frameShot(race.shots[index]!, local, t, cars, frame)
      expect(Number.isFinite(frame.position.x + frame.position.y + frame.position.z)).toBe(true)
      expect(frame.position.distanceTo(frame.target)).toBeGreaterThan(1)
      expect(frame.fov).toBeGreaterThan(3)
      expect(frame.fov).toBeLessThan(70)
    }
  })
})
