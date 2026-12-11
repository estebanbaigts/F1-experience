import { describe, expect, it } from 'vitest'
import data from './data/spa-track.json'
import {
  CENTRE_LAP,
  LAP,
  QUALI_PACE,
  RACE_PACE,
  ROW_COUNT,
  curvatureAt,
  distanceAtTime,
  locateOnLine,
  newPose,
  poseAt,
  roomAt,
  speedAt,
  speedProfile,
} from './track'

const kmh = (v: number) => v * 3.6

describe('Spa lap data', () => {
  it('is a closed lap of the right length', () => {
    // Official length 7 004 m; the centre line of the model is within half a percent.
    expect(Math.abs(CENTRE_LAP - 7004) / 7004).toBeLessThan(0.005)
    const first = data.points[0]!
    const last = data.points[ROW_COUNT - 1]!
    expect(Math.hypot(first[0]! - last[0]!, first[2]! - last[2]!)).toBeCloseTo(data.step, 0)
  })

  it('keeps a plausible width and the racing line inside the edges', () => {
    for (const [, , , left, right, , , offset] of data.points as number[][]) {
      expect(left! + right!).toBeGreaterThan(8)
      expect(left! + right!).toBeLessThan(26)
      expect(left! - offset!).toBeGreaterThanOrEqual(0.79)
      expect(right! + offset!).toBeGreaterThanOrEqual(0.79)
    }
  })

  it('starts under the gantry, heading down the grid (+Z)', () => {
    const pose = poseAt(0, 0, newPose())
    expect(Math.abs(pose.z)).toBeLessThan(1)
    expect(Math.abs(pose.yaw)).toBeLessThan(0.15)
  })
})

describe('racing line', () => {
  it('is continuous all the way round, wrap included', () => {
    const a = newPose()
    const b = newPose()
    for (let u = 0; u < LAP; u += 0.5) {
      poseAt(u, 0, a)
      poseAt(u + 0.5, 0, b)
      expect(Math.hypot(b.x - a.x, b.z - a.z)).toBeLessThan(0.6)
      const turn = Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw))
      // 0.5 m along the tightest corner (La Source, about 15 m) turns the car by about 2°.
      expect(Math.abs(turn)).toBeLessThan(0.06)
      expect(Math.abs(b.y - a.y)).toBeLessThan(0.15)
    }
    poseAt(LAP, 0, a)
    poseAt(0, 0, b)
    expect(Math.hypot(b.x - a.x, b.z - a.z)).toBeLessThan(1e-6)
  })

  it('climbs Raidillon and leaves room either side', () => {
    // Raidillon: about 1 km from the gantry, the road rises by 10 m over 100 m or so.
    const bottom = poseAt(930, 0, newPose()).y
    const top = poseAt(1060, 0, newPose()).y
    expect(top - bottom).toBeGreaterThan(10)
    for (let u = 0; u < LAP; u += 4) {
      const room = roomAt(u)
      expect(room.left).toBeGreaterThan(0.75)
      expect(room.right).toBeGreaterThan(0.75)
    }
  })

  it('turns right at La Source and left-right at the Bus Stop', () => {
    expect(curvatureAt(248)).toBeLessThan(-1 / 25)
    const busStop = [6560, 6580, 6600, 6620, 6640].map(curvatureAt)
    expect(Math.min(...busStop)).toBeLessThan(-1 / 40)
    expect(Math.max(...busStop)).toBeGreaterThan(1 / 40)
  })
})

describe('speed profile', () => {
  const quali = speedProfile(QUALI_PACE)
  const race = speedProfile(RACE_PACE)

  it('laps in the time of a modern pole lap, slower on race pace', () => {
    expect(quali.lapTime).toBeGreaterThan(98)
    expect(quali.lapTime).toBeLessThan(104)
    expect(race.lapTime).toBeGreaterThan(quali.lapTime + 1)
    expect(race.lapTime).toBeLessThan(110)
  })

  it('slows for the corners as a 2026 car does', () => {
    const slowest = (from: number, to: number) => {
      let v = Infinity
      for (let u = from; u <= to; u += 2) v = Math.min(v, speedAt(quali, u))
      return kmh(v)
    }
    expect(slowest(150, 350)).toBeGreaterThan(50) // La Source
    expect(slowest(150, 350)).toBeLessThan(80)
    expect(slowest(900, 1100)).toBeGreaterThan(240) // Eau Rouge – Raidillon
    expect(slowest(6500, 6700)).toBeGreaterThan(60) // Bus Stop
    expect(slowest(6500, 6700)).toBeLessThan(100)
    expect(kmh(speedAt(quali, 1900))).toBeGreaterThan(320) // end of the Kemmel straight
  })

  it('maps time to distance consistently with the profile', () => {
    expect(distanceAtTime(quali, 0)).toBe(0)
    expect(distanceAtTime(quali, quali.lapTime)).toBeCloseTo(LAP, 3)
    expect(distanceAtTime(quali, quali.lapTime * 2.5)).toBeCloseTo(LAP * 2 + distanceAtTime(quali, quali.lapTime / 2), 3)
    let previous = 0
    for (let t = 0.1; t < quali.lapTime; t += 0.1) {
      const u = distanceAtTime(quali, t)
      expect(u).toBeGreaterThan(previous)
      // Never faster than the top speed.
      expect(u - previous).toBeLessThanOrEqual(QUALI_PACE.topSpeed * 0.1 + 1e-6)
      previous = u
    }
  })
})

describe('locateOnLine', () => {
  it('finds a point of the racing line, and how far to its left a point lies', () => {
    const pose = newPose()
    for (const [u, d] of [
      [120, 0],
      [1500, 2.5],
      [4000, -3],
      [6900, 1],
    ] as const) {
      poseAt(u, d, pose)
      const found = locateOnLine(pose.x, pose.z)
      expect(found.u).toBeCloseTo(u, 0)
      expect(found.d).toBeCloseTo(d, 1)
    }
  })
})
