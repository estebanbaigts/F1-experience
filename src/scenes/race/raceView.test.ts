import { beforeEach, describe, expect, it } from 'vitest'
import { frameOrbit, newCameraFrame, tvFov, tvShot } from './raceCamera'
import { followCar, followedCar, nextView, raceView, VIEWS } from './raceView'
import { newSample } from './sim'

const ACT3 = ['mercedes', 'red-bull', 'ferrari', 'audi', 'red-bull', 'mercedes']
const ACT4 = ['mercedes', 'red-bull', 'ferrari']

describe('following a car', () => {
  beforeEach(() => raceView.set({ view: 'director', team: '', nth: 0 }))

  it('follows the hero until the visitor picks a car', () => {
    expect(followedCar(ACT3, 0)).toBe(0)
  })

  it('finds the same car again by its team, the second of a team included', () => {
    followCar(ACT3, 4)
    expect(raceView.get()).toMatchObject({ team: 'red-bull', nth: 1 })
    expect(followedCar(ACT3, 0)).toBe(4)
    // An act with a single Red Bull: that one.
    expect(followedCar(ACT4, 0)).toBe(1)
  })

  it('falls back on the hero when the team is not in the act', () => {
    followCar(ACT3, 3)
    expect(followedCar(ACT4, 0)).toBe(0)
  })

  it('leaves the director cameras for the chase camera, keeps any other camera', () => {
    followCar(ACT4, 2)
    expect(raceView.get().view).toBe('chase')
    raceView.set({ view: 'tv' })
    followCar(ACT4, 1)
    expect(raceView.get().view).toBe('tv')
  })

  it('cycles through every camera', () => {
    const seen = new Set<string>()
    for (let i = 0; i < VIEWS.length; i++) {
      nextView()
      seen.add(raceView.get().view)
    }
    expect(seen.size).toBe(VIEWS.length)
  })
})

describe('trackside cameras', () => {
  it('hand the car on to the next camera once it has gone past', () => {
    const spots: number[] = []
    for (let u = 1000; u < 2000; u += 5) {
      const { spot } = tvShot(u, 0)
      // Never more than 45 m behind the car, never more than one spacing ahead of it.
      expect(u - spot.u).toBeLessThanOrEqual(45)
      expect(spot.u - u).toBeLessThan(130)
      if (spots[spots.length - 1] !== spot.u) spots.push(spot.u)
    }
    expect(spots.length).toBeGreaterThan(6)
    for (let i = 1; i < spots.length; i++) expect(spots[i]!).toBeGreaterThan(spots[i - 1]!)
  })

  it('stand off the track and zoom in on a distant car', () => {
    const { spot } = tvShot(1500, 0)
    expect(Math.abs(spot.side)).toBeGreaterThan(5)
    const near = newCameraFrame()
    near.position.set(0, 0, 0)
    near.target.set(0, 0, 10)
    const far = newCameraFrame()
    far.position.set(0, 0, 0)
    far.target.set(0, 0, 100)
    expect(tvFov(far)).toBeLessThan(tvFov(near))
  })
})

describe('free camera', () => {
  it('turns around the car at the chosen distance, behind it at yaw 0', () => {
    const car = newSample()
    car.u = 1500
    const frame = frameOrbit(car, { yaw: 0, pitch: 0.3, distance: 10 }, newCameraFrame())
    expect(frame.position.distanceTo(frame.target)).toBeCloseTo(10)
    const ahead = newSample()
    ahead.u = 1510
    const front = frameOrbit(ahead, { yaw: 0, pitch: 0.3, distance: 10 }, newCameraFrame())
    // Behind: the camera is further from the point 10 m ahead than the car is.
    expect(frame.position.distanceTo(front.target)).toBeGreaterThan(frame.target.distanceTo(front.target))
  })
})
