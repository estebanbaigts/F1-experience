import { distanceGain, doppler, exhaustGain, newGearbox, stepGearbox, throttleOf, type Gearbox, type Shift } from './engineModel'
import { glide, sleeper, type Mixer } from './mixer'
import { createRandom } from '../lib/random'
import type { Samples } from './samples'
import { createCarVoice, type CarSound } from './voices/carVoice'
import { createGarage, type Garage } from './voices/garage'
import { lightsOut, startLight } from './voices/oneShots'
import { createOutdoor, type Outdoor } from './voices/outdoor'

/** One car as the scene sees it this frame. */
export interface SoundCar {
  x: number
  y: number
  z: number
  /** Direction of travel in the ground plane (unit vector). */
  fx: number
  fz: number
  /** Speed, m/s. */
  v: number
  /** Held back by a corner or the car ahead. */
  slowing: boolean
  recharging: boolean
  /** Tyres at the limit (0–1), wheels on a kerb (0–1). */
  squeal: number
  kerb: number
  /** Revs the clutch holds in first gear: idle, or launch revs on the grid. */
  minRpm: number
}

/** Everything the soundscape needs from the film for one frame. */
export interface SoundFrame {
  /** Real seconds since the previous frame. */
  dt: number
  /** Race seconds played this frame (0 when the race is paused on a frame). */
  step: number
  /** The act on stage: when it changes, every car voice is cut and starts afresh. */
  act: number
  /** Level of each stage (0–1). */
  garage: number
  grid: number
  race: number
  /** How fast the race plays compared with real time (0 paused, 1 real time). */
  pace: number
  /** People within earshot (0–1). */
  crowd: number
  /** Camera position and its right-hand direction. */
  listener: { x: number; y: number; z: number; rx: number; ry: number; rz: number }
  cars: readonly SoundCar[]
  /** Start lights on (0–5), and whether they have gone out. */
  lights: number
  lightsOut: boolean
  /** A cheer from the crowd this frame (0 for none). */
  cheer: number
}

export interface Soundscape {
  update(frame: SoundFrame): void
  disconnect(): void
}

/** Distance (m) at which an engine plays at full level. */
const REFERENCE = 7
/** Cars beyond this are not worth a voice (m). */
const AUDIBLE = 900
/** A camera jump larger than this in one frame is a cut, not motion (m). */
const CUT = 12

interface CarState {
  box: Gearbox
  /** Gear change this frame (none on a car's first frame: its gearbox only catches up). */
  shift: Shift
  fresh: boolean
  v: number
  acceleration: number
  throttle: number
  distance: number
  radial: number
}

const newCarState = (): CarState => ({ box: newGearbox(), shift: null, fresh: true, v: 0, acceleration: 0, throttle: 1, distance: -1, radial: 0 })

/**
 * The film's sound: picks the voices each stage needs and feeds them from the scene, frame by
 * frame. `voices` is how many cars can be heard at once (fewer on modest devices); `samples` are
 * the recordings the engines are made of.
 */
export function createSoundscape(mixer: Mixer, voices: number, samples: Samples): Soundscape {
  const { ctx } = mixer
  const random = createRandom(2026)
  const garage: Garage = createGarage(mixer, random, samples.engines[0]!)
  const outdoorBus = ctx.createGain()
  outdoorBus.gain.value = 0
  outdoorBus.connect(mixer.master)
  const outdoor: Outdoor = createOutdoor(mixer, outdoorBus, random)

  // One pool of car voices, given to the loudest cars of whatever stage is on.
  const loops = samples.engines
  const pool = Array.from({ length: voices }, (_, v) =>
    createCarVoice(mixer, mixer.cars, mixer.trackSend, random, loops[v % loops.length]!),
  )
  const owner = new Array<number>(voices).fill(-1)

  // Parts of the graph go to sleep once they have been silent for a while.
  const sleep = {
    garage: [sleeper(mixer.garage, mixer.master), sleeper(mixer.garageReturn, mixer.master)],
    cars: [sleeper(mixer.carsFilter, mixer.master)],
    outdoor: [sleeper(outdoorBus, mixer.master), sleeper(mixer.trackReturn, mixer.master)],
  }
  const heard = { garage: 0, cars: 0, outdoor: 0 }
  /** Wakes a part at once when it is needed, puts it to sleep after two silent seconds. */
  function keepAwake(part: keyof typeof sleep, needed: boolean, time: number) {
    if (needed) heard[part] = time
    const awake = time - heard[part] < 2
    for (const s of sleep[part]) s(awake)
  }

  let cars: CarState[] = []
  let act = -1
  let pace = 0
  let lit = 0
  let out = false
  const camera = { x: 0, y: 0, z: 0, speed: 0, known: false }
  const sound: CarSound = {
    rpm: 0,
    throttle: 0,
    shift: null,
    speed: 0,
    recharging: false,
    squeal: 0,
    kerb: 0,
    distance: 0,
    pan: 0,
    doppler: 1,
    level: 0,
  }

  /** Gives the pool's voices to the loudest cars, keeping a voice on its car while it stays in. */
  function assign(loudness: readonly number[], time: number) {
    const ranked = loudness
      .map((l, i) => [l, i] as const)
      .filter(([l]) => l > 0)
      .sort((a, b) => b[0] - a[0])
      .slice(0, pool.length)
      .map(([, i]) => i)
    owner.forEach((car, v) => {
      if (car >= 0 && !ranked.includes(car)) {
        owner[v] = -1
        pool[v]!.cut(time)
      }
    })
    for (const car of ranked) {
      if (owner.includes(car)) continue
      const free = owner.indexOf(-1)
      if (free >= 0) owner[free] = car
    }
  }

  return {
    update(f) {
      const time = ctx.currentTime
      const dt = Math.max(f.dt, 1e-3)

      if (f.act !== act) {
        act = f.act
        cars = []
        owner.fill(-1)
        pool.forEach((v) => v.cut(time))
        lit = f.lights
        out = f.lightsOut
      }
      while (cars.length < f.cars.length) cars.push(newCarState())

      // The race paused on a frame: its sound sinks and dulls; it comes back as soon as it moves.
      const target = Math.min(Math.abs(f.pace), 1)
      pace += (target - pace) * (1 - Math.exp(-dt / (target > pace ? 0.06 : 0.45)))
      const presence = 0.06 + 0.94 * pace

      glide(mixer.garage.gain, f.garage, time, 0.3)
      glide(mixer.grid.gain, f.grid, time, 0.3)
      // On the grid the cars play in real time; in the race they follow the playhead.
      glide(mixer.cars.gain, Math.max(f.grid, f.race * presence), time, 0.05)
      glide(mixer.carsFilter.frequency, f.race > 0 ? 280 + 17700 * pace * pace : 18000, time, 0.05)
      glide(mixer.garageReturn.gain, 0.5 * f.garage, time, 0.3)
      glide(mixer.trackReturn.gain, 0.55 * Math.max(f.grid, f.race * presence), time, 0.1)
      glide(outdoorBus.gain, Math.max(f.grid, f.race), time, 0.3)
      keepAwake('garage', f.garage > 0, time)
      keepAwake('cars', f.cars.length > 0 && Math.max(f.grid, f.race) > 0, time)
      keepAwake('outdoor', Math.max(f.grid, f.race) > 0, time)

      // Listener.
      const l = f.listener
      if (camera.known) {
        const moved = Math.hypot(l.x - camera.x, l.y - camera.y, l.z - camera.z)
        if (moved < CUT) camera.speed += (moved / dt - camera.speed) * (1 - Math.exp(-dt / 0.15))
      }
      camera.x = l.x
      camera.y = l.y
      camera.z = l.z
      camera.known = true

      garage.update(time, f.garage > 0.01)
      outdoor.update(time, f.crowd, f.race > 0 ? camera.speed * pace : camera.speed)
      if (f.cheer > 0) outdoor.cheer(time, f.cheer)

      // Start lights.
      if (f.grid > 0) {
        for (let i = lit; i < f.lights; i++) startLight(mixer, mixer.grid, mixer.trackSend, time + 0.01, i)
        if (f.lightsOut && !out) lightsOut(mixer, mixer.grid, mixer.trackSend, time + 0.01)
      }
      lit = f.lights
      out = f.lightsOut

      // Cars: gearbox, throttle and where each one is heard from.
      const loudness = f.cars.map((c, i) => {
        const s = cars[i]!
        const dx = c.x - l.x
        const dy = c.y - l.y
        const dz = c.z - l.z
        const distance = Math.hypot(dx, dy, dz)
        if (s.distance >= 0 && Math.abs(distance - s.distance) < CUT) {
          s.radial += ((distance - s.distance) / dt - s.radial) * (1 - Math.exp(-dt / 0.08))
        } else s.radial = 0
        s.distance = distance
        if (f.step !== 0) {
          s.acceleration = (c.v - s.v) / f.step
          s.v = c.v
        }
        const throttle = throttleOf(s.acceleration, c.slowing)
        s.throttle += (throttle - s.throttle) * (1 - Math.exp(-dt / 0.05))
        const shift = stepGearbox(s.box, c.v, c.minRpm)
        s.shift = s.fresh ? null : shift
        s.fresh = false
        return distance < AUDIBLE ? distanceGain(distance, REFERENCE) : 0
      })
      assign(loudness, time)

      pool.forEach((voice, v) => {
        const i = owner[v]!
        if (i < 0) return
        const c = f.cars[i]!
        const s = cars[i]!
        sound.shift = s.shift
        sound.rpm = s.box.rpm
        sound.throttle = s.throttle
        sound.speed = c.v
        sound.recharging = c.recharging
        sound.squeal = c.squeal
        sound.kerb = c.kerb
        sound.distance = s.distance
        // Stereo: where the car is relative to the camera's right hand.
        const inv = 1 / Math.max(s.distance, 0.5)
        sound.pan = ((c.x - l.x) * l.rx + (c.y - l.y) * l.ry + (c.z - l.z) * l.rz) * inv
        sound.doppler = doppler(s.radial)
        // Heard from behind, the exhaust points at the listener.
        const behind = -((l.x - c.x) * c.fx + (l.z - c.z) * c.fz) * inv
        sound.level = 0.55 * loudness[i]! * exhaustGain(behind)
        voice.update(sound, time)
      })
    },
    disconnect() {
      garage.disconnect()
      outdoor.disconnect()
      outdoorBus.disconnect()
      for (const v of pool) v.disconnect()
    },
  }
}
