import type { Mixer } from '../mixer'
import type { Random } from '../../lib/random'

/**
 * Short sounds scheduled at a given time: each builds its own nodes, plays once and stops, so the
 * browser can collect it.
 */

/** Connects `node` to a bus and a reverb send, at a stereo position. */
function place(mixer: Mixer, node: AudioNode, bus: AudioNode, send: AudioNode, pan: number, wet: number): void {
  const panner = mixer.ctx.createStereoPanner()
  panner.pan.value = Math.min(Math.max(pan, -1), 1)
  node.connect(panner).connect(bus)
  const sendLevel = mixer.ctx.createGain()
  sendLevel.gain.value = wet
  panner.connect(sendLevel).connect(send)
}

/** A noise source playing from `at` for `duration` seconds. */
function burst(mixer: Mixer, colour: 'white' | 'pink' | 'brown', at: number, duration: number, random: Random): AudioBufferSourceNode {
  const source = mixer.ctx.createBufferSource()
  source.buffer = mixer.noise[colour]
  source.start(at, random() * 4)
  source.stop(at + duration)
  return source
}

/** Attack–hold–release envelope on a new gain node. */
function envelope(ctx: BaseAudioContext, at: number, peak: number, attack: number, hold: number, release: number): GainNode {
  const g = ctx.createGain()
  g.gain.setValueAtTime(0, at)
  g.gain.linearRampToValueAtTime(peak, at + attack)
  g.gain.setValueAtTime(peak, at + attack + hold)
  g.gain.setTargetAtTime(0, at + attack + hold, release / 4)
  return g
}

/**
 * A pneumatic wheel gun: the hammer rattling at 40–55 Hz, the air motor's whine and the exhaust
 * hiss, in one to three bursts.
 */
export function wheelGun(mixer: Mixer, bus: AudioNode, send: AudioNode, at: number, pan: number, random: Random): number {
  const { ctx } = mixer
  const bursts = 1 + Math.floor(random() * 3)
  let t = at
  for (let b = 0; b < bursts; b++) {
    const length = 0.22 + random() * 0.4
    const level = 0.32 + random() * 0.15

    const rattle = burst(mixer, 'white', t, length + 0.2, random)
    const band = ctx.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = 1700 + random() * 900
    band.Q.value = 1.4
    const hammer = ctx.createGain()
    hammer.gain.value = 0.4
    const rate = ctx.createOscillator()
    rate.type = 'square'
    rate.frequency.value = 40 + random() * 15
    const depth = ctx.createGain()
    depth.gain.value = 0.6
    rate.connect(depth).connect(hammer.gain)
    rate.start(t)
    rate.stop(t + length + 0.2)
    const env = envelope(ctx, t, level, 0.01, length, 0.06)
    rattle.connect(band).connect(hammer).connect(env)
    place(mixer, env, bus, send, pan, 0.5)

    const motor = ctx.createOscillator()
    motor.type = 'sawtooth'
    const spin = 1500 + random() * 700
    motor.frequency.setValueAtTime(spin * 0.55, t)
    motor.frequency.exponentialRampToValueAtTime(spin, t + 0.07)
    motor.frequency.setTargetAtTime(spin * 0.5, t + length, 0.05)
    const motorTone = ctx.createBiquadFilter()
    motorTone.type = 'lowpass'
    motorTone.frequency.value = 4500
    const motorEnv = envelope(ctx, t, level * 0.1, 0.03, length, 0.12)
    motor.connect(motorTone).connect(motorEnv)
    motor.start(t)
    motor.stop(t + length + 0.4)
    place(mixer, motorEnv, bus, send, pan, 0.5)

    const hiss = burst(mixer, 'white', t, length + 0.4, random)
    const hissBand = ctx.createBiquadFilter()
    hissBand.type = 'highpass'
    hissBand.frequency.value = 4200
    const hissEnv = envelope(ctx, t + 0.02, level * 0.25, 0.02, length, 0.2)
    hiss.connect(hissBand).connect(hissEnv)
    place(mixer, hissEnv, bus, send, pan, 0.6)

    t += length + 0.12 + random() * 0.35
  }
  return t - at
}

/** A spanner or a wheel nut set down on metal: inharmonic partials ringing out. */
export function clink(mixer: Mixer, bus: AudioNode, send: AudioNode, at: number, pan: number, random: Random): void {
  const { ctx } = mixer
  const base = 1100 + random() * 1600
  const level = 0.04 + random() * 0.05
  const ratios = [1, 2.76, 5.4, 8.93]
  ratios.forEach((ratio, i) => {
    // Partials above what the output can carry would only alias.
    if (base * ratio > ctx.sampleRate * 0.45) return
    const osc = ctx.createOscillator()
    osc.frequency.value = base * ratio
    const decay = (0.35 + random() * 0.4) / (1 + i * 1.3)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, at)
    g.gain.linearRampToValueAtTime(level / (1 + i), at + 0.002)
    g.gain.setTargetAtTime(0, at + 0.002, decay / 4)
    osc.connect(g)
    osc.start(at)
    osc.stop(at + decay * 1.5 + 0.05)
    place(mixer, g, bus, send, pan, 0.7)
  })
}

/**
 * The air compressor in the back of the garage: motor rumble for a few seconds, then the
 * pressure valve's hiss as it stops. Returns how long it runs.
 */
export function compressor(mixer: Mixer, bus: AudioNode, send: AudioNode, at: number, random: Random): number {
  const { ctx } = mixer
  const run = 4 + random() * 5
  const pan = -0.5 + random() * 0.3

  const motor = ctx.createOscillator()
  motor.type = 'sawtooth'
  motor.frequency.setValueAtTime(22, at)
  motor.frequency.linearRampToValueAtTime(49, at + 0.6)
  motor.frequency.setValueAtTime(49, at + run)
  motor.frequency.linearRampToValueAtTime(18, at + run + 0.9)
  const tone = ctx.createBiquadFilter()
  tone.type = 'lowpass'
  tone.frequency.value = 380
  const env = envelope(ctx, at, 0.12, 0.5, run, 0.8)
  motor.connect(tone).connect(env)
  motor.start(at)
  motor.stop(at + run + 1.5)
  place(mixer, env, bus, send, pan, 0.4)

  const pump = burst(mixer, 'pink', at, run + 1, random)
  const pumpBand = ctx.createBiquadFilter()
  pumpBand.type = 'bandpass'
  pumpBand.frequency.value = 850
  pumpBand.Q.value = 1.1
  const pumpEnv = envelope(ctx, at, 0.05, 0.5, run, 0.6)
  pump.connect(pumpBand).connect(pumpEnv)
  place(mixer, pumpEnv, bus, send, pan, 0.4)

  const release = burst(mixer, 'white', at + run, 1.2, random)
  const releaseBand = ctx.createBiquadFilter()
  releaseBand.type = 'bandpass'
  releaseBand.frequency.value = 3400
  releaseBand.Q.value = 0.7
  const releaseEnv = envelope(ctx, at + run, 0.12, 0.01, 0.15, 0.7)
  release.connect(releaseBand).connect(releaseEnv)
  place(mixer, releaseEnv, bus, send, pan, 0.6)
  return run + 1.5
}

/** The team radio opening: a click of squelch, then the beep. */
export function radioBeep(mixer: Mixer, bus: AudioNode, send: AudioNode, at: number, pan: number, random: Random): void {
  const { ctx } = mixer
  const squelch = burst(mixer, 'white', at, 0.1, random)
  const band = ctx.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.value = 1900
  band.Q.value = 1.2
  const env = envelope(ctx, at, 0.05, 0.003, 0.05, 0.03)
  squelch.connect(band).connect(env)
  place(mixer, env, bus, send, pan, 0.4)

  const beep = ctx.createOscillator()
  beep.frequency.value = 1050
  const beepEnv = envelope(ctx, at + 0.09, 0.035, 0.004, 0.09, 0.02)
  beep.connect(beepEnv)
  beep.start(at + 0.09)
  beep.stop(at + 0.3)
  place(mixer, beepEnv, bus, send, pan, 0.4)
}

/**
 * One of the five start lights coming on: the relay's clack and a short tone. The gantry itself
 * is silent; the tone is the convention of TV graphics and racing games, a sound design choice.
 */
export function startLight(mixer: Mixer, bus: AudioNode, send: AudioNode, at: number, index: number): void {
  const { ctx } = mixer
  const tone = ctx.createOscillator()
  tone.type = 'sine'
  tone.frequency.value = 880
  const overtone = ctx.createOscillator()
  overtone.frequency.value = 1760
  const overLevel = ctx.createGain()
  overLevel.gain.value = 0.18
  overtone.connect(overLevel)
  // The last light is held a touch longer: the wait begins.
  const hold = index === 4 ? 0.3 : 0.16
  const env = envelope(ctx, at, 0.16, 0.006, hold, 0.06)
  tone.connect(env)
  overLevel.connect(env)
  for (const o of [tone, overtone]) {
    o.start(at)
    o.stop(at + hold + 0.3)
  }
  place(mixer, env, bus, send, 0, 0.35)

  const thump = ctx.createOscillator()
  thump.frequency.setValueAtTime(140, at)
  thump.frequency.exponentialRampToValueAtTime(55, at + 0.06)
  const thumpEnv = envelope(ctx, at, 0.22, 0.002, 0.01, 0.08)
  thump.connect(thumpEnv)
  thump.start(at)
  thump.stop(at + 0.2)
  place(mixer, thumpEnv, bus, send, 0, 0.5)
}

/** All five lights going out together: just the relays letting go. */
export function lightsOut(mixer: Mixer, bus: AudioNode, send: AudioNode, at: number): void {
  const { ctx } = mixer
  const thump = ctx.createOscillator()
  thump.frequency.setValueAtTime(110, at)
  thump.frequency.exponentialRampToValueAtTime(45, at + 0.05)
  const env = envelope(ctx, at, 0.18, 0.002, 0.01, 0.06)
  thump.connect(env)
  thump.start(at)
  thump.stop(at + 0.2)
  place(mixer, env, bus, send, 0, 0.5)
}
