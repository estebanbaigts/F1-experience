import { airCutoff, cycleHz, engineHarmonics, firingHz, type Shift } from '../engineModel'
import { glide, noiseSource, type Mixer } from '../mixer'
import type { Random } from '../random'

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

/** Shared by every engine: built once per context. */
const waves = new WeakMap<BaseAudioContext, PeriodicWave>()
function engineWave(ctx: BaseAudioContext): PeriodicWave {
  let wave = waves.get(ctx)
  if (!wave) {
    const { real, imag } = engineHarmonics(54, 3)
    wave = ctx.createPeriodicWave(real, imag)
    waves.set(ctx, wave)
  }
  return wave
}

/** Soft clipping: the engine note gets its grain from being driven into it. */
const curves = new WeakMap<BaseAudioContext, Float32Array<ArrayBuffer>>()
function saturation(ctx: BaseAudioContext): Float32Array<ArrayBuffer> {
  let curve = curves.get(ctx)
  if (!curve) {
    curve = new Float32Array(1024)
    for (let i = 0; i < curve.length; i++) {
      const x = (i / (curve.length - 1)) * 2 - 1
      curve[i] = Math.tanh(2.2 * x) / Math.tanh(2.2)
    }
    curves.set(ctx, curve)
  }
  return curve
}

/**
 * One car: the engine (harmonic tone, combustion grit, turbo, electric motor, overrun pops),
 * the tyres (rolling roar, squeal, kerbs), and its place in the stereo field.
 */
export function createCarVoice(mixer: Mixer, bus: AudioNode, send: AudioNode, random: Random): CarVoice {
  const { ctx } = mixer
  const now = ctx.currentTime

  // Engine tone: the harmonics of one engine cycle.
  const tone = ctx.createOscillator()
  tone.setPeriodicWave(engineWave(ctx))
  tone.frequency.value = 40
  const toneLevel = ctx.createGain()
  toneLevel.gain.value = 0.55

  // Combustion grit: band of noise pulsing at the firing frequency.
  const gritNoise = noiseSource(mixer, 'white', random())
  const gritBand = ctx.createBiquadFilter()
  gritBand.type = 'bandpass'
  gritBand.Q.value = 0.9
  const gritPulse = ctx.createGain()
  gritPulse.gain.value = 0.5
  const pulse = ctx.createOscillator()
  pulse.frequency.value = 40
  const pulseDepth = ctx.createGain()
  pulseDepth.gain.value = 0.5
  pulse.connect(pulseDepth).connect(gritPulse.gain)
  const gritLevel = ctx.createGain()
  gritLevel.gain.value = 0.2
  gritNoise.connect(gritBand).connect(gritPulse).connect(gritLevel)

  // Drive, saturation, exhaust resonance, then the brightness the throttle opens.
  const drive = ctx.createGain()
  drive.gain.value = 1
  const shaper = ctx.createWaveShaper()
  shaper.curve = saturation(ctx)
  shaper.oversample = '2x'
  const body = ctx.createBiquadFilter()
  body.type = 'peaking'
  body.frequency.value = 1500
  body.Q.value = 0.8
  body.gain.value = 4
  const bright = ctx.createBiquadFilter()
  bright.type = 'lowpass'
  bright.Q.value = 0.7
  bright.frequency.value = 3000
  // Below the engine's cycle there is only mud: cut it.
  const clean = ctx.createBiquadFilter()
  clean.type = 'highpass'
  clean.frequency.value = 70
  clean.Q.value = 0.7
  const engineLevel = ctx.createGain()
  engineLevel.gain.value = 0
  // Separate from the level so that gear-change dips never fight the per-frame glides.
  const shiftDip = ctx.createGain()
  shiftDip.gain.value = 1
  toneLevel.connect(drive)
  gritLevel.connect(drive)
  tone.connect(toneLevel)
  drive.connect(shaper).connect(body).connect(bright).connect(clean).connect(engineLevel).connect(shiftDip)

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

  const oscillators = [tone, pulse, turbo, whine, kerbRate]
  for (const o of oscillators) o.start(now)
  const sources = [gritNoise, popNoise, roadNoise, squealNoise, kerbNoise]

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
      const cycle = cycleHz(s.rpm) * pitch
      const firing = firingHz(s.rpm) * pitch
      glide(tone.frequency, cycle, time, 0.012)
      glide(pulse.frequency, firing, time, 0.012)
      glide(gritBand.frequency, Math.min(firing * 2.2, 9000), time, 0.02)

      // On throttle the engine is driven harder, louder and brighter; lifted, it goes dull.
      const t = s.throttle
      glide(drive.gain, 0.9 + 1.6 * t, time, 0.04)
      glide(gritLevel.gain, 0.12 + 0.22 * t, time, 0.04)
      glide(bright.frequency, 1700 + 5200 * t + s.rpm * 0.15, time, 0.05)
      glide(body.frequency, 900 + s.rpm * 0.08, time, 0.05)
      glide(engineLevel.gain, (0.35 + 0.65 * t) * Math.min(s.rpm / 6000, 1), time, 0.04)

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
