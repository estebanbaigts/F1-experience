import { describe, expect, it } from 'vitest'
import { GARAGE_ROOM, impulseResponse, noise, TRACK_SPACE } from './buffers'
import {
  airCutoff,
  distanceGain,
  doppler,
  ENGINE,
  exhaustGain,
  GEAR_TOP,
  gridRevs,
  launchRevs,
  newGearbox,
  stepGearbox,
  throttleOf,
} from './engineModel'
import { createRandom } from '../lib/random'
import { ENGINE_LOOPS, loopRate, loopRpm } from './samples'

describe('random', () => {
  it('repeats with the same seed and stays in [0, 1)', () => {
    const a = createRandom(7)
    const b = createRandom(7)
    for (let i = 0; i < 1000; i++) {
      const x = a()
      expect(x).toBe(b())
      expect(x).toBeGreaterThanOrEqual(0)
      expect(x).toBeLessThan(1)
    }
  })
})

describe('noise', () => {
  for (const colour of ['white', 'pink', 'brown'] as const) {
    it(`${colour}: deterministic, peak 0.9, loops without a click`, () => {
      const data = noise(colour, 48000, 3)
      expect(data).toEqual(noise(colour, 48000, 3))
      let peak = 0
      let step = 0
      for (let i = 1; i < data.length; i++) {
        peak = Math.max(peak, Math.abs(data[i]!))
        step = Math.max(step, Math.abs(data[i]! - data[i - 1]!))
      }
      expect(peak).toBeCloseTo(0.9, 5)
      // The jump from the last sample back to the first is no larger than any jump inside.
      expect(Math.abs(data[0]! - data[data.length - 1]!)).toBeLessThanOrEqual(step + 1e-6)
    })
  }

  it('brown noise is darker than white noise', () => {
    const roughness = (d: Float32Array) => {
      let s = 0
      for (let i = 1; i < d.length; i++) s += Math.abs(d[i]! - d[i - 1]!)
      return s / d.length
    }
    expect(roughness(noise('brown', 48000, 1))).toBeLessThan(roughness(noise('white', 48000, 1)) / 10)
  })
})

describe('impulse responses', () => {
  for (const [name, room] of [
    ['garage', GARAGE_ROOM],
    ['track', TRACK_SPACE],
  ] as const) {
    it(`${name}: unit energy, silent before the predelay, fading out`, () => {
      const rate = 48000
      const [left, right] = impulseResponse(rate, room, 1)
      for (const data of [left, right]) {
        let energy = 0
        for (const s of data) energy += s * s
        expect(energy).toBeCloseTo(1, 5)
        expect(data[Math.floor(room.predelay * rate) - 1]).toBe(0)
        const tenth = Math.floor(data.length / 10)
        const sum = (from: number) => data.slice(from, from + tenth).reduce((n, s) => n + s * s, 0)
        expect(sum(data.length - tenth)).toBeLessThan(sum(0) * 1e-3)
      }
      expect(left).not.toEqual(right)
    })
  }
})

describe('gearbox', () => {
  it('climbs through the eight gears without passing the shift point, then drops back', () => {
    const box = newGearbox()
    let ups = 0
    for (let v = 0; v <= 345 / 3.6; v += 0.1) {
      if (stepGearbox(box, v, launchRevs(v)) === 'up') ups++
      expect(box.rpm).toBeLessThanOrEqual(ENGINE.shift + 1)
      if (box.gear > 0) expect(box.rpm).toBeGreaterThan(7500)
    }
    expect(box.gear).toBe(GEAR_TOP.length - 1)
    expect(ups).toBe(GEAR_TOP.length - 1)
    let downs = 0
    for (let v = 345 / 3.6; v >= 60 / 3.6; v -= 0.1) {
      if (stepGearbox(box, v, ENGINE.idle) === 'down') downs++
      // Braking into a hairpin, the revs stay up: each lower gear is taken as soon as it fits.
      expect(box.rpm).toBeGreaterThan(8000)
    }
    expect(box.gear).toBe(0)
    expect(downs).toBe(GEAR_TOP.length - 1)
  })

  it('holds launch revs at rest, and idles on the grid between blips', () => {
    const box = newGearbox()
    stepGearbox(box, 0, launchRevs(0))
    expect(box.rpm).toBe(ENGINE.hold)
    expect(Math.min(...Array.from({ length: 300 }, (_, i) => gridRevs(i / 30, 2, false)))).toBe(ENGINE.idle)
    expect(Math.max(...Array.from({ length: 300 }, (_, i) => gridRevs(i / 30, 2, false)))).toBeGreaterThan(8000)
    for (let i = 0; i < 100; i++) expect(Math.abs(gridRevs(i / 37, 1, true) - ENGINE.hold)).toBeLessThanOrEqual(320)
  })
})

describe('listening', () => {
  it('level falls with distance, highs fall faster', () => {
    expect(distanceGain(2, 7)).toBe(1)
    expect(distanceGain(70, 7)).toBeCloseTo(0.1)
    expect(airCutoff(1)).toBeGreaterThan(airCutoff(100))
    expect(airCutoff(5000)).toBe(600)
  })

  it('Doppler raises an approaching car and lowers a receding one, within bounds', () => {
    expect(doppler(-50)).toBeGreaterThan(1)
    expect(doppler(50)).toBeLessThan(1)
    expect(doppler(0)).toBe(1)
    expect(doppler(-1e6)).toBe(doppler(-120))
  })

  it('the exhaust is louder from behind', () => {
    expect(exhaustGain(1)).toBe(1)
    expect(exhaustGain(-1)).toBeCloseTo(0.6)
  })

  it('throttle follows the car', () => {
    expect(throttleOf(5, false)).toBe(1)
    expect(throttleOf(0, true)).toBe(0.4)
    expect(throttleOf(-30, true)).toBe(0)
  })
})

describe('engine recordings', () => {
  it('every loop is a file of the site', () => {
    const files = Object.keys(import.meta.glob('/public/assets/audio/*.wav')).map((f) => f.replace('/public', ''))
    for (const loop of ENGINE_LOOPS) expect(files).toContain(loop.url)
  })

  it('plays a loop at its own speed at its own revs, slower below, and shifts with Doppler', () => {
    expect(loopRate(11800, 11800, 1)).toBe(1)
    expect(loopRate(5900, 11800, 1)).toBeCloseTo(0.5, 6)
    expect(loopRate(11800, 11800, 0.9)).toBeCloseTo(0.9, 6)
  })

  it('plays the firing frequency of the revs: three firings per turn of a V6', () => {
    for (const { line } of ENGINE_LOOPS) {
      expect(line * loopRate(12000, loopRpm(line), 1)).toBeCloseTo(600, 6)
      expect(line * loopRate(9000, loopRpm(line), 1)).toBeCloseTo(450, 6)
    }
  })
})
