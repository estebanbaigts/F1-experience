import { airCutoff, type Shift } from '../engineModel'
import { loopRate } from '../samples'
import { glide, noiseSource, type Mixer } from '../mixer'
import type { Random } from '../../lib/random'

/** What one car sounds like at this frame, as heard from the camera. */
export interface CarSound {
  rpm: number
  /** 0 lifted, 1 flat out. */
  throttle: number
  /** Gear change made this frame. */
  shift: Shift
  /** Road speed, m/s. */
  speed: number
  /** The MGU-K is recharging the battery (rear lights flashing). */
  recharging: boolean
  /** Tyres at or past the limit of grip (0–1). */
  squeal: number
  /** Wheels on a kerb (0–1). */
  kerb: number
  /** Distance to the listener (m), its stereo position (−1 left, 1 right) and pitch factor. */
  distance: number
  pan: number
  doppler: number
  /** Level after distance, exhaust direction and the stage's own fades (0–1). */
  level: number
}

export interface CarVoice {
  update(sound: CarSound, time: number): void
  /** Silences the voice at once (it is about to follow another car). */
  cut(time: number): void
  disconnect(): void
}

/**
 * The exciter: the band above `from` Hz is saturated, and what the saturation adds above `keep` Hz
 * is mixed in at `level` at full throttle. Tuned on the two loops for about four times more energy
 * between 2 and 4 kHz (docs/suivi.md).
 */
const EXCITER = { from: 400, keep: 2000, drive: 8, level: 0.25 } as const

/** A tanh curve: the harder the drive, the squarer the wave and the richer its harmonics. */
function saturation(drive: number): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(1024)
  for (let i = 0; i < curve.length; i++) curve[i] = Math.tanh(drive * ((i / (curve.length - 1)) * 2 - 1))
  return curve
}

/**
 * One car: the engine (a real recording, played at the speed of the revs, with the turbo, the
 * electric motor and overrun pops on top), the tyres (rolling roar, squeal, kerbs), and its place
 * in the stereo field.
 */
export function createCarVoice(
  mixer: Mixer,
  bus: AudioNode,
  send: AudioNode,
  random: Random,
  engine: { buffer: AudioBuffer; rpm: number },
): CarVoice {
  const { ctx } = mixer
  const now = ctx.currentTime

  // The engine: a loop cut from a recording of a V6 turbo hybrid, started at a random point so
  // that two cars on the same loop never play in step.
  const recording = ctx.createBufferSource()
  recording.buffer = engine.buffer
  recording.loop = true
  recording.playbackRate.value = 0.5
  // Throttle opens the sound up: lifted, the exhaust goes dull and quieter.
  const bright = ctx.createBiquadFilter()
  bright.type = 'lowpass'
  bright.Q.value = 0.6
  bright.frequency.value = 3000
  const rasp = ctx.createBiquadFilter()
  rasp.type = 'peaking'
  rasp.frequency.value = 2400
  rasp.Q.value = 0.9
  rasp.gain.value = 0
  const engineLevel = ctx.createGain()
  engineLevel.gain.value = 0
  // Separate from the level so that gear-change dips never fight the per-frame glides.
  const shiftDip = ctx.createGain()
  shiftDip.gain.value = 1
  recording.connect(bright).connect(rasp).connect(engineLevel).connect(shiftDip)

  // The recording was made trackside, at a distance: the air took most of its highs. An exciter
  // rebuilds them from the engine's own sound: its upper part, saturated, gives harmonics that
  // follow the note, mixed back in as the throttle opens (and dulled with the rest when lifted).
  const exciterBand = ctx.createBiquadFilter()
  exciterBand.type = 'highpass'
  exciterBand.frequency.value = EXCITER.from
  const exciterShape = ctx.createWaveShaper()
  exciterShape.curve = saturation(EXCITER.drive)
  exciterShape.oversample = '2x'
  const exciterAir = ctx.createBiquadFilter()
  exciterAir.type = 'highpass'
  exciterAir.frequency.value = EXCITER.keep
  const exciterLevel = ctx.createGain()
  exciterLevel.gain.value = 0
  recording.connect(exciterBand).connect(exciterShape).connect(exciterAir).connect(exciterLevel).connect(bright)

  // Turbo whistle and the electric motor's whine.
  const turbo = ctx.createOscillator()
  turbo.frequency.value = 3000
  const turboLevel = ctx.createGain()
  turboLevel.gain.value = 0
  turbo.connect(turboLevel)
  const whine = ctx.createOscillator()
  whine.type = 'triangle'
  whine.frequency.value = 400
  const whineLevel = ctx.createGain()
  whineLevel.gain.value = 0
  whine.connect(whineLevel)

  // Overrun pops and upshift cracks.
  const popNoise = noiseSource(mixer, 'white', random())
  const popBand = ctx.createBiquadFilter()
  popBand.type = 'bandpass'
  popBand.frequency.value = 700
  popBand.Q.value = 1.2
  const popLevel = ctx.createGain()
  popLevel.gain.value = 0
  popNoise.connect(popBand).connect(popLevel)

  // Tyres: rolling roar, squeal, kerb rumble.
  const roadNoise = noiseSource(mixer, 'brown', random())
  const road = ctx.createBiquadFilter()
  road.type = 'lowpass'
  road.frequency.value = 300
  const roadLevel = ctx.createGain()
  roadLevel.gain.value = 0
  roadNoise.connect(road).connect(roadLevel)
  const squealNoise = noiseSource(mixer, 'white', random())
  const squealBand = ctx.createBiquadFilter()
  squealBand.type = 'bandpass'
  squealBand.frequency.value = 1150
  squealBand.Q.value = 6
  const squealLevel = ctx.createGain()
  squealLevel.gain.value = 0
  squealNoise.connect(squealBand).connect(squealLevel)
  // Kerbs: road noise chopped by the painted ridges as the wheels run over them.
  const kerbNoise = noiseSource(mixer, 'brown', random())
  const kerbRate = ctx.createOscillator()
  kerbRate.type = 'square'
  kerbRate.frequency.value = 40
  const kerbChop = ctx.createGain()
  kerbChop.gain.value = 0
  kerbRate.connect(kerbChop.gain)
  const kerbBody = ctx.createBiquadFilter()
  kerbBody.type = 'bandpass'
  kerbBody.frequency.value = 180
  kerbBody.Q.value = 0.8
  const kerbLevel = ctx.createGain()
  kerbLevel.gain.value = 0
  kerbNoise.connect(kerbChop).connect(kerbBody).connect(kerbLevel)

  // Distance: level, air absorption, stereo position.
  const near = ctx.createGain()
  near.gain.value = 0
  const air = ctx.createBiquadFilter()
  air.type = 'lowpass'
  air.frequency.value = 18000
  air.Q.value = 0.5
  const panner = ctx.createStereoPanner()
  for (const node of [shiftDip, turboLevel, whineLevel, popLevel, roadLevel, squealLevel, kerbLevel]) node.connect(near)
  near.connect(air).connect(panner)
  panner.connect(bus)
  const sendLevel = ctx.createGain()
  sendLevel.gain.value = 0.18
  panner.connect(sendLevel).connect(send)

  const oscillators = [turbo, whine, kerbRate]
  for (const o of oscillators) o.start(now)
  recording.start(now, random() * engine.buffer.duration)
  const sources = [recording, popNoise, roadNoise, squealNoise, kerbNoise]

  let boost = 0
  let nextPop = 0

  function pop(at: number, amount: number) {
    popLevel.gain.setValueAtTime(0, at)
    popLevel.gain.linearRampToValueAtTime(amount, at + 0.002)
    popLevel.gain.setTargetAtTime(0, at + 0.002, 0.01)
  }

  return {
    update(s, time) {
      const pitch = s.doppler
      glide(recording.playbackRate, loopRate(Math.max(s.rpm, 1000), engine.rpm, pitch), time, 0.012)

      // On throttle the engine is open and loud; lifted, it goes dull.
      const t = s.throttle
      glide(bright.frequency, 1500 + 14000 * t * t + s.rpm * 0.1, time, 0.05)
      glide(rasp.gain, 4 * t, time, 0.05)
      glide(exciterLevel.gain, EXCITER.level * t, time, 0.05)
      glide(engineLevel.gain, (0.4 + 0.6 * t) * Math.min(Math.max(s.rpm / 8000, 0.45), 1), time, 0.04)

      // Turbo spools with throttle and revs; the motor whines with road speed, more when harvesting.
      boost += ((t * Math.min(s.rpm / 11000, 1)) - boost) * 0.06
      glide(turbo.frequency, (2600 + 5400 * boost) * pitch, time, 0.08)
      glide(turboLevel.gain, 0.012 * boost, time, 0.08)
      glide(whine.frequency, Math.max(s.speed, 2) * 32 * pitch, time, 0.03)
      glide(whineLevel.gain, (s.recharging ? 0.035 : 0.008) * Math.min(s.speed / 40, 1), time, 0.1)

      // Upshift: a 30 ms torque cut and an exhaust crack. Lifted at high revs: pops.
      if (s.shift === 'up') {
        shiftDip.gain.setValueAtTime(1, time)
        shiftDip.gain.linearRampToValueAtTime(0.35, time + 0.012)
        shiftDip.gain.linearRampToValueAtTime(1, time + 0.045)
        pop(time + 0.004, 0.5 * t)
      }
      if (t < 0.3 && s.rpm > 7500 && time >= nextPop) {
        pop(time + random() * 0.01, 0.12 + 0.3 * random())
        nextPop = time + 0.04 + random() * 0.18
      }

      // Tyres.
      const roll = Math.min(s.speed / 90, 1.2)
      glide(road.frequency, 180 + s.speed * 6, time, 0.1)
      glide(roadLevel.gain, 0.5 * roll * roll, time, 0.1)
      glide(squealBand.frequency, (1050 + 200 * s.squeal) * pitch, time, 0.05)
      glide(squealLevel.gain, 0.35 * s.squeal, time, 0.05)
      glide(kerbRate.frequency, Math.min(Math.max(s.speed, 8), 90), time, 0.05)
      glide(kerbLevel.gain, 0.6 * s.kerb * Math.min(s.speed / 30, 1), time, 0.04)

      // Distance.
      glide(near.gain, s.level, time, 0.03)
      glide(air.frequency, airCutoff(s.distance), time, 0.05)
      glide(panner.pan, Math.min(Math.max(s.pan, -1), 1), time, 0.03)
    },
    cut(time) {
      near.gain.cancelScheduledValues(time)
      near.gain.setValueAtTime(0, time)
    },
    disconnect() {
      for (const o of oscillators) o.stop()
      for (const src of sources) src.stop()
      panner.disconnect()
      sendLevel.disconnect()
    },
  }
}
