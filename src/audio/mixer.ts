import { GARAGE_ROOM, impulseResponse, noise, TRACK_SPACE, type NoiseColour } from './buffers'

/**
 * The mixing desk: one bus per stage of the film, two reverbs (the garage, the open circuit) and
 * a master chain that keeps the sum under control. Works on a live AudioContext or an
 * OfflineAudioContext alike.
 */
export interface Mixer {
  readonly ctx: BaseAudioContext
  /** Overall level: ramps up when sound is switched on, down when it is switched off. */
  readonly master: GainNode
  /** Act I, in the pit garage. */
  readonly garage: GainNode
  /** Act II, on the grid: the start lights. */
  readonly grid: GainNode
  /** The cars, on the grid and in the race. Its filter closes when the race is paused on a frame. */
  readonly cars: GainNode
  readonly carsFilter: BiquadFilterNode
  /** Sends into the reverbs, and their returns. */
  readonly garageSend: GainNode
  readonly garageReturn: GainNode
  readonly trackSend: GainNode
  readonly trackReturn: GainNode
  readonly noise: Readonly<Record<NoiseColour, AudioBuffer>>
}

/** Seconds of noise per buffer: long enough that its loop is never heard. */
const NOISE_SECONDS = 6

function buffer(ctx: BaseAudioContext, channels: readonly Float32Array[]): AudioBuffer {
  const out = ctx.createBuffer(channels.length, channels[0]!.length, ctx.sampleRate)
  channels.forEach((data, c) => out.getChannelData(c).set(data))
  return out
}

function gain(ctx: BaseAudioContext, value: number): GainNode {
  const node = ctx.createGain()
  node.gain.value = value
  return node
}

export function createMixer(ctx: BaseAudioContext): Mixer {
  const length = Math.round(NOISE_SECONDS * ctx.sampleRate)
  const noiseBuffers = {
    white: buffer(ctx, [noise('white', length, 11)]),
    pink: buffer(ctx, [noise('pink', length, 23)]),
    brown: buffer(ctx, [noise('brown', length, 37)]),
  }

  // Master chain: a gentle bus compressor, then a limiter that never lets the sum clip.
  const master = gain(ctx, 0)
  const glue = ctx.createDynamicsCompressor()
  glue.threshold.value = -20
  glue.knee.value = 12
  glue.ratio.value = 3
  glue.attack.value = 0.01
  glue.release.value = 0.25
  const limiter = ctx.createDynamicsCompressor()
  limiter.threshold.value = -4
  limiter.knee.value = 0
  limiter.ratio.value = 20
  limiter.attack.value = 0.002
  limiter.release.value = 0.1
  master.connect(glue).connect(limiter).connect(ctx.destination)

  const garage = gain(ctx, 0)
  const grid = gain(ctx, 0)
  const cars = gain(ctx, 0)
  const carsFilter = ctx.createBiquadFilter()
  carsFilter.type = 'lowpass'
  carsFilter.frequency.value = 18000
  carsFilter.Q.value = 0.5
  garage.connect(master)
  grid.connect(master)
  cars.connect(carsFilter).connect(master)

  const garageSend = gain(ctx, 1)
  const garageVerb = ctx.createConvolver()
  garageVerb.normalize = false
  garageVerb.buffer = buffer(ctx, impulseResponse(ctx.sampleRate, GARAGE_ROOM, 5))
  const garageReturn = gain(ctx, 0)
  garageSend.connect(garageVerb).connect(garageReturn).connect(master)

  const trackSend = gain(ctx, 1)
  const trackVerb = ctx.createConvolver()
  trackVerb.normalize = false
  trackVerb.buffer = buffer(ctx, impulseResponse(ctx.sampleRate, TRACK_SPACE, 7))
  const trackReturn = gain(ctx, 0)
  trackSend.connect(trackVerb).connect(trackReturn).connect(master)

  return { ctx, master, garage, grid, cars, carsFilter, garageSend, garageReturn, trackSend, trackReturn, noise: noiseBuffers }
}

/** A looping noise source, started at a random point of its buffer so that voices never align. */
export function noiseSource(mixer: Mixer, colour: NoiseColour, offset: number): AudioBufferSourceNode {
  const source = mixer.ctx.createBufferSource()
  source.buffer = mixer.noise[colour]
  source.loop = true
  source.start(0, offset * NOISE_SECONDS)
  return source
}

/** Moves a parameter smoothly towards `value` (time constant `tau`, seconds). */
export function glide(param: AudioParam, value: number, time: number, tau: number): void {
  param.setTargetAtTime(value, time, tau)
}

/**
 * Connects `node` to `to` only while it is needed: a part of the graph that nothing pulls costs
 * the browser nothing. Returns a switch.
 */
export function sleeper(node: AudioNode, to: AudioNode): (awake: boolean) => void {
  let on = true
  return (awake) => {
    if (awake === on) return
    on = awake
    if (awake) node.connect(to)
    else node.disconnect(to)
  }
}
