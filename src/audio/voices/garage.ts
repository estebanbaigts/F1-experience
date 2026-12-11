import { distanceGain, doppler, ENGINE, newGearbox, stepGearbox } from '../engineModel'
import { noiseSource, type Mixer } from '../mixer'
import { between, type Random } from '../../lib/random'
import { createCarVoice, type CarSound } from './carVoice'
import { clink, compressor, radioBeep, wheelGun } from './oneShots'
import { createTalker } from './talker'

/**
 * Act I: the pit garage before the race. A bed of room tone, light-ramp hum and the fans of the
 * tyre-blanket controllers, and on top of it the crew at work: wheel guns, tools, the compressor,
 * the radio, voices, and now and then a car rolling down the pit lane on its speed limiter.
 */
export interface Garage {
  /** `active` is false when the garage is not heard: nothing new is scheduled. */
  update(time: number, active: boolean): void
  disconnect(): void
}

/** How far ahead events are scheduled, seconds. */
const LOOKAHEAD = 0.12
/** The pit lane runs past the garage's open front, this far from the listener (m). */
const PIT_LANE = 16
/** Pit lane speed limit, m/s (80 km/h). */
const PIT_SPEED = 80 / 3.6
const PASS_LENGTH = 110

export function createGarage(mixer: Mixer, random: Random, engine: { buffer: AudioBuffer; rpm: number }): Garage {
  const { ctx } = mixer
  const bus = mixer.garage
  const send = mixer.garageSend
  const nodes: AudioNode[] = []

  // Room tone: the low rumble of a big concrete box.
  const room = noiseSource(mixer, 'brown', random())
  const roomTone = ctx.createBiquadFilter()
  roomTone.type = 'lowpass'
  roomTone.frequency.value = 240
  const roomLevel = ctx.createGain()
  roomLevel.gain.value = 0.05
  room.connect(roomTone).connect(roomLevel).connect(bus)

  // Light ramps: mains hum and its harmonics.
  const hum = ctx.createOscillator()
  const humWave = ctx.createPeriodicWave(new Float32Array([0, 0.2, 1, 0.3, 0.45, 0.1, 0.18, 0.05, 0.08]), new Float32Array(9))
  hum.setPeriodicWave(humWave)
  hum.frequency.value = 50
  const humLevel = ctx.createGain()
  humLevel.gain.value = 0.012
  hum.connect(humLevel).connect(bus)

  // Fans of the blanket controllers and the car's cooling blowers.
  const fan = noiseSource(mixer, 'pink', random())
  const fanBand = ctx.createBiquadFilter()
  fanBand.type = 'bandpass'
  fanBand.frequency.value = 520
  fanBand.Q.value = 0.6
  const fanLevel = ctx.createGain()
  fanLevel.gain.value = 0.07
  fan.connect(fanBand).connect(fanLevel).connect(bus)
  const blade = ctx.createOscillator()
  blade.frequency.value = 118
  const bladeLevel = ctx.createGain()
  bladeLevel.gain.value = 0.006
  blade.connect(bladeLevel).connect(bus)
  hum.start()
  blade.start()
  nodes.push(roomLevel, humLevel, fanLevel, bladeLevel)

  const talkers = [
    createTalker(mixer, bus, send, random, 108, -0.5),
    createTalker(mixer, bus, send, random, 132, 0.35),
    createTalker(mixer, bus, send, random, 205, 0.6),
  ]

  // A car rolling past on the limiter, heard through the garage's open front.
  const passer = createCarVoice(mixer, bus, send, random, engine)
  const box = newGearbox()
  const sound: CarSound = {
    rpm: ENGINE.idle,
    throttle: 0.5,
    shift: null,
    speed: PIT_SPEED,
    recharging: false,
    squeal: 0,
    kerb: 0,
    distance: 100,
    pan: 0,
    doppler: 1,
    level: 0,
  }

  const next = {
    gun: ctx.currentTime + between(random, 2, 5),
    clink: ctx.currentTime + between(random, 1, 3),
    compressor: ctx.currentTime + between(random, 10, 18),
    radio: ctx.currentTime + between(random, 6, 12),
    pass: ctx.currentTime + between(random, 9, 15),
  }
  let passStart = -1

  return {
    update(time, active) {
      const until = time + LOOKAHEAD
      if (!active) {
        // Nothing piles up while the garage is silent: events resume from now when it returns.
        for (const key of Object.keys(next) as (keyof typeof next)[]) next[key] = Math.max(next[key], time + 1)
        passStart = -1
        sound.level = 0
        passer.update(sound, time)
        return
      }
      for (const t of talkers) t.update(time, until)
      if (next.gun < until) {
        const length = wheelGun(mixer, bus, send, next.gun, between(random, -0.8, 0.8), random)
        next.gun += length + between(random, 3, 10)
      }
      if (next.clink < until) {
        clink(mixer, bus, send, next.clink, between(random, -0.9, 0.9), random)
        next.clink += between(random, 0.8, 5)
      }
      if (next.compressor < until) {
        next.compressor += compressor(mixer, bus, send, next.compressor, random) + between(random, 25, 45)
      }
      if (next.radio < until) {
        radioBeep(mixer, bus, send, next.radio, between(random, -0.6, 0.6), random)
        next.radio += between(random, 9, 22)
      }
      if (passStart < 0 && next.pass < until) {
        passStart = next.pass
        next.pass += PASS_LENGTH / PIT_SPEED + between(random, 18, 35)
      }

      if (passStart >= 0 && time >= passStart) {
        const along = -PASS_LENGTH / 2 + (time - passStart) * PIT_SPEED
        const distance = Math.hypot(along, PIT_LANE)
        stepGearbox(box, PIT_SPEED, ENGINE.idle)
        // The limiter cuts in and out: the revs stutter a little.
        sound.rpm = box.rpm + 140 * Math.sin(time * 2 * Math.PI * 9)
        sound.distance = distance * 2.5
        sound.pan = (along / distance) * 0.85
        sound.doppler = doppler((along / distance) * PIT_SPEED)
        sound.level = 0.55 * distanceGain(distance, 12)
        passer.update(sound, time)
        if (along > PASS_LENGTH / 2) {
          passStart = -1
          sound.level = 0
          passer.update(sound, time)
        }
      }
    },
    disconnect() {
      room.stop()
      fan.stop()
      hum.stop()
      blade.stop()
      for (const n of nodes) n.disconnect()
      for (const t of talkers) t.disconnect()
      passer.disconnect()
    },
  }
}
