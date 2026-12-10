import { describe, expect, it } from 'vitest'
import { GRID } from './config'
import { launchDistance, placeCar, reactionTime } from './grid'

/** Half the width of a 2026 car (1 900 mm) and its length with the overhangs, rounded up. */
const HALF_WIDTH = 0.95
const LENGTH = 5.8

describe('grid placement', () => {
  const cars = GRID.slots.map((slot) => placeCar(slot))

  it('parks every car behind its box line, front axle just behind it', () => {
    GRID.slots.forEach((slot, i) => {
      const [, , z] = cars[i]!.position
      expect(z).toBeLessThan(slot.bar[1])
      expect(slot.bar[1] - z).toBeCloseTo(GRID.setback, 1)
    })
  })

  it('never lets two cars overlap', () => {
    for (let a = 0; a < cars.length; a++) {
      for (let b = a + 1; b < cars.length; b++) {
        const [ax, , az] = cars[a]!.position
        const [bx, , bz] = cars[b]!.position
        const apart = Math.abs(ax - bx) > HALF_WIDTH * 2 + 0.5 || Math.abs(az - bz) > LENGTH
        expect(apart).toBe(true)
      }
    }
  })

  it('orders the grid from pole backwards, alternating sides', () => {
    for (let i = 1; i < cars.length; i++) {
      expect(cars[i]!.position[2]).toBeLessThan(cars[i - 1]!.position[2])
      expect(Math.sign(cars[i]!.position[0] + 2.5)).not.toBe(Math.sign(cars[i - 1]!.position[0] + 2.5))
    }
  })

  it('moves a launched car forward and up the slope', () => {
    const parked = placeCar(GRID.slots[0]!)
    const moved = placeCar(GRID.slots[0]!, 20)
    expect(moved.position[2] - parked.position[2]).toBeCloseTo(20 * Math.cos(GRID.heading), 3)
    expect(moved.position[1]).toBeGreaterThan(parked.position[1])
  })
})

describe('launch', () => {
  it('waits for the reaction time, then accelerates', () => {
    expect(launchDistance(0.1, 0.2)).toBe(0)
    expect(launchDistance(1.2, 0.2)).toBeCloseTo(0.5 * GRID.launch.acceleration)
    expect(launchDistance(2.2, 0.2)).toBeGreaterThan(launchDistance(1.2, 0.2) * 3)
  })

  it('gives every driver a reaction time within the spread', () => {
    const [min, max] = GRID.launch.reaction
    GRID.slots.forEach((_, i) => {
      const r = reactionTime(i)
      expect(r).toBeGreaterThanOrEqual(min)
      expect(r).toBeLessThanOrEqual(max)
    })
  })
})
